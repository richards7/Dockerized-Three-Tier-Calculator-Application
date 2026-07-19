# AWS EC2 & Route 53 Deployment Guide

This guide provides a step-by-step, manual workflow to deploy the Dockerized Three-Tier Calculator Application to AWS using EC2 (Compute) and Route 53 (DNS).

---

## Phase 1: Create and Configure the EC2 Instance

1. **Log in to the AWS Management Console.**
2. Navigate to the **EC2 Dashboard**.
3. Click the orange **Launch instance** button.
4. **Name and tags:**
   - Name: `Calculator-App-Server`
5. **Application and OS Images (Amazon Machine Image):**
   - Select **Ubuntu**.
   - Choose `Ubuntu Server 22.04 LTS (HVM), SSD Volume Type` (Ensure it says "Free tier eligible").
6. **Instance type:**
   - Select `t2.micro` (Free tier eligible).
7. **Key pair (login):**
   - Click **Create new key pair**.
   - Key pair name: `calculator-key`
   - Key pair type: `RSA`
   - Private key file format: `.pem` (for Mac/Linux) or `.ppk` (for Windows PuTTY).
   - Click **Create key pair** (this will download the file to your computer. Keep it safe!).
8. **Network settings:**
   - Ensure a default VPC and Subnet are selected.
   - Auto-assign public IP: **Enable**.
   - Under Firewall (security groups), choose **Create security group**.
   - Check **Allow SSH traffic from Anywhere** (Port 22).
   - Check **Allow HTTP traffic from the internet** (Port 80).
   - Check **Allow HTTPS traffic from the internet** (Port 443).
9. **Configure storage:**
   - Leave as default (e.g., 8 GB gp2 or gp3). Free tier allows up to 30 GB.
10. Click **Launch instance** in the bottom right corner.

---

## Phase 2: Configure a Free Domain (DuckDNS)

*Since Route 53 hosted zones cost money, we will use DuckDNS for a 100% free domain name.*

1. Navigate to the **EC2 Dashboard**, click on your new instance, and copy its **Public IPv4 address**.
2. Go to [DuckDNS.org](https://www.duckdns.org/) and log in (e.g., using your GitHub or Google account).
3. In the "sub domain" box, type a name for your portfolio project (e.g., `richards-calculator`).
4. Click **add domain**.
5. You will see your new domain in the list below. In the **current ip** field, paste the **EC2 Public IPv4 address** you copied earlier.
6. Click **update ip**.
7. Your application will now be accessible at `http://<your-subdomain>.duckdns.org` (once you deploy it in Phase 4).

---

## Phase 3: Connect to the Server & Install Dependencies

1. Open your local terminal (Mac/Linux) or command prompt/PuTTY (Windows).
2. Navigate to the folder where you downloaded `calculator-key.pem`.
3. Set the correct permissions for the key so it is kept private:
   - **Mac/Linux:**
     ```bash
     chmod 400 calculator-key.pem
     ```
   - **Windows:** 
     If you get a "WARNING: UNPROTECTED PRIVATE KEY FILE!" error, run these exact commands in your **Command Prompt (CMD)** in the folder where the key is located:
     ```cmd
     icacls.exe calculator-key.pem /reset
     icacls.exe calculator-key.pem /grant:r "%USERNAME%:(R)"
     icacls.exe calculator-key.pem /inheritance:r
     ```
4. SSH into the EC2 instance:
   ```bash
   ssh -i "calculator-key.pem" ubuntu@<YOUR_EC2_PUBLIC_IP>
   ```
5. Once inside the EC2 server, update the system packages:
   ```bash
   sudo apt update && sudo apt upgrade -y
   ```
6. Install Docker:
   ```bash
   sudo apt install docker.io -y
   ```
7. Start and enable the Docker service:
   ```bash
   sudo systemctl start docker
   sudo systemctl enable docker
   ```
8. Install Docker Compose (V2):
   ```bash
   sudo apt install docker-compose-v2 -y
   ```
   *(Alternatively, run `sudo apt install docker-compose` if V2 is not available in the repo).*
9. Add the `ubuntu` user to the docker group so you don't have to type `sudo` for every docker command:
   ```bash
   sudo usermod -aG docker ubuntu
   ```
10. **Log out and log back in** for the permissions to take effect:
    ```bash
    exit
    ssh -i "calculator-key.pem" ubuntu@<YOUR_EC2_PUBLIC_IP>
    ```

---

## Phase 4: Deploy the Application

1. Clone your project repository onto the server:
   *(Ensure you have pushed your latest code to GitHub first)*
   ```bash
   git clone https://github.com/your-username/Dockerized-Three-Tier-Calculator-Application.git
   cd Dockerized-Three-Tier-Calculator-Application
   ```
2. Set up the environment variables:
   ```bash
   cp .env.example .env
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```
3. Edit the root `.env` file to ensure the proxy uses port 80 (the default internet port):
   ```bash
   nano .env
   ```
   Ensure `PROXY_PORT=80` is set. Save (`Ctrl+O`, `Enter`) and exit (`Ctrl+X`).
4. Build and run the Docker containers in the background:
   ```bash
   docker compose up --build -d
   ```
5. Verify the containers are running:
   ```bash
   docker compose ps
   ```

---

## Phase 5: Verification

1. Open your web browser.
2. Type in your domain name (e.g., `http://yourdomain.com`) or the EC2 Public IP address if DNS hasn't propagated yet.
3. You should see the fully functioning Calculator application.
4. Test a calculation to ensure the backend and MongoDB are communicating properly.

---

## Phase 7: Secure the Application with HTTPS (Let's Encrypt)

*Now that your application is accessible via HTTP, we will secure it with a free TLS certificate.*

1. Connect to your EC2 server via SSH.
2. Navigate to your project folder:
   ```bash
   cd ~/Dockerized-Three-Tier-Calculator-Application
   ```
3. Open your `.env` file and set your domain and email:
   ```bash
   nano .env
   ```
   *Change `DOMAIN_NAME` to your DuckDNS domain (e.g., `richards-calc.duckdns.org`)*
   *Change `LETSENCRYPT_EMAIL` to your real email address.*
   *(Save and exit: `Ctrl+O`, `Enter`, `Ctrl+X`)*
4. Make the initialization script executable:
   ```bash
   chmod +x init-letsencrypt.sh
   ```
5. Run the initialization script (this will take a minute or two):
   ```bash
   ./init-letsencrypt.sh
   ```
6. **Verification:** Open your browser and go to `http://your-domain.duckdns.org`. It should automatically redirect you to the secure `https://` version with a padlock icon! Your certificates will now renew automatically every 12 hours via the background `certbot` container.

---

## Phase 6: Automate DuckDNS IP Updates (Dynamic DNS)

*When you stop and start your EC2 instance, its public IP address changes. This automated script will update DuckDNS every 1 minute so your domain never breaks.*

1. Log into your EC2 server via SSH.
2. Create a new directory for the DuckDNS script:
   ```bash
   mkdir ~/duckdns
   cd ~/duckdns
   ```
3. Create the script file:
   ```bash
   nano duck.sh
   ```
4. Paste the following line into the file. **You must replace `YOUR_DOMAIN` and `YOUR_TOKEN` with the exact values from your DuckDNS dashboard:**
   ```bash
   echo url="https://www.duckdns.org/update?domains=YOUR_DOMAIN&token=YOUR_TOKEN&ip=" | curl -k -o ~/duckdns/duck.log -K -
   ```
   *(Save and exit: `Ctrl+O`, `Enter`, `Ctrl+X`)*
5. Make the script executable:
   ```bash
   chmod 700 duck.sh
   ```
6. Open your cron tab (task scheduler):
   ```bash
   crontab -e
   ```
   *(If it asks you to select an editor, choose `nano`)*
7. Scroll to the very bottom of the file and paste this line to run the script every 1 minute:
   ```bash
   * * * * * ~/duckdns/duck.sh >/dev/null 2>&1
   ```
8. Save and exit (`Ctrl+O`, `Enter`, `Ctrl+X`).

Your EC2 server will now automatically tell DuckDNS its new IP address every 1 minute, even if you restart the server!
