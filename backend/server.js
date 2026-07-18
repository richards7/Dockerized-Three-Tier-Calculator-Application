const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const crypto = require("crypto");
const log = require("./logger");

const app = express();

// ──────────────────────────────────────
// Middleware
// ──────────────────────────────────────

// Trust the reverse proxy (Nginx) — required for rate-limit IP detection
app.set("trust proxy", 1);

// Security headers
app.use(helmet());

// CORS — allow requests from the proxy / frontend
app.use(cors());

// Body parsing
app.use(express.json());

// Request ID middleware — uses X-Request-ID from Nginx or generates one
app.use((req, _res, next) => {
    req.requestId = req.headers["x-request-id"] || crypto.randomUUID();
    next();
});

// HTTP request logging via morgan → structured JSON
app.use(
    morgan((tokens, req, res) => {
        const entry = {
            service: "backend",
            event: "HTTP_REQUEST",
            requestId: req.requestId,
            method: tokens.method(req, res),
            url: tokens.url(req, res),
            status: Number(tokens.status(req, res)),
            responseTime: `${tokens["response-time"](req, res)}ms`,
            contentLength: tokens.res(req, res, "content-length") || "0",
        };
        return JSON.stringify(entry);
    })
);

// Rate limiting — 100 requests per 15-minute window per IP
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: "Too many requests. Please try again later.",
    },
});

app.use("/calculate", apiLimiter);

// ──────────────────────────────────────
// MongoDB Connection (with retry)
// ──────────────────────────────────────

const connectDB = async () => {

    try {

        await mongoose.connect(
            process.env.MONGO_URI || "mongodb://db:27017/calculator"
        );

        log({
            service: "backend",
            event: "DB_CONNECTED",
        });

    }

    catch (err) {

        log({
            service: "backend",
            event: "DB_CONNECTION_FAILED",
            error: err.message,
        }, "error");

        setTimeout(connectDB, 5000);

    }

};

connectDB();

// ──────────────────────────────────────
// Schema
// ──────────────────────────────────────

const CalcSchema = new mongoose.Schema({

    operation: {
        type: String,
        required: true
    },

    a: Number,

    b: Number,

    result: Number,

    createdAt: {
        type: Date,
        default: Date.now
    }

});

const Calc = mongoose.model("Calc", CalcSchema);

// ──────────────────────────────────────
// Calculation Function
// ──────────────────────────────────────

function calculate(operation, a, b) {

    switch (operation) {

        case "add":
            return a + b;

        case "subtract":
            return a - b;

        case "multiply":
            return a * b;

        case "divide":

            if (b === 0) {
                throw new Error("Division by zero is not allowed");
            }

            return a / b;

        default:
            throw new Error("Invalid operation");

    }

}

// ──────────────────────────────────────
// Routes
// ──────────────────────────────────────

app.post("/calculate", async (req, res) => {

    try {

        const { operation, a, b } = req.body;

        const numA = Number(a);
        const numB = Number(b);

        if (isNaN(numA) || isNaN(numB)) {

            return res.status(400).json({
                error: "Both inputs must be valid numbers."
            });

        }

        const result = calculate(operation, numA, numB);

        const saved = await Calc.create({

            operation,
            a: numA,
            b: numB,
            result

        });

        log({

            service: "backend",
            event: "CALCULATION",
            requestId: req.requestId,
            operation,
            input: {
                a: numA,
                b: numB
            },
            result,
            documentId: saved._id,

        });

        res.status(200).json({

            operation,
            result,
            saved: true

        });

    }

    catch (err) {

        log({

            service: "backend",
            event: "CALCULATION_FAILED",
            requestId: req.requestId,
            error: err.message,

        }, "error");

        res.status(400).json({

            error: err.message

        });

    }

});

// ──────────────────────────────────────
// History
// ──────────────────────────────────────

app.get("/history", async (req, res) => {

    try {

        const data = await Calc.find().sort({ createdAt: -1 });

        log({

            service: "backend",
            event: "FETCH_HISTORY",
            requestId: req.requestId,
            count: data.length,

        });

        res.status(200).json(data);

    }

    catch (err) {

        log({

            service: "backend",
            event: "FETCH_HISTORY_FAILED",
            requestId: req.requestId,
            error: err.message,

        }, "error");

        res.status(500).json({

            error: "Failed to fetch history."

        });

    }

});

// ──────────────────────────────────────
// Health Check
// ──────────────────────────────────────

app.get("/health", (_req, res) => {

    const dbState = mongoose.connection.readyState;

    const dbStatus = {
        0: "DISCONNECTED",
        1: "CONNECTED",
        2: "CONNECTING",
        3: "DISCONNECTING",
    };

    res.status(dbState === 1 ? 200 : 503).json({

        status: dbState === 1 ? "UP" : "DEGRADED",
        service: "calculator-backend",
        database: dbStatus[dbState] || "UNKNOWN",
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),

    });

});

// ──────────────────────────────────────
// Server
// ──────────────────────────────────────

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {

    log({

        service: "backend",
        event: "SERVER_STARTED",
        port: PORT,
        nodeEnv: process.env.NODE_ENV || "development",

    });

});

// ──────────────────────────────────────
// Graceful Shutdown
// ──────────────────────────────────────

function shutdown(signal) {

    log({
        service: "backend",
        event: "SHUTDOWN_INITIATED",
        signal,
    }, "warn");

    server.close(async () => {

        try {
            await mongoose.connection.close();

            log({
                service: "backend",
                event: "SHUTDOWN_COMPLETE",
                signal,
            });

        } catch (err) {

            log({
                service: "backend",
                event: "SHUTDOWN_ERROR",
                error: err.message,
            }, "error");

        }

        process.exit(0);
    });

    // Force exit after 10 seconds if graceful shutdown stalls
    setTimeout(() => {
        log({
            service: "backend",
            event: "SHUTDOWN_FORCED",
            signal,
        }, "error");
        process.exit(1);
    }, 10000);

}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));