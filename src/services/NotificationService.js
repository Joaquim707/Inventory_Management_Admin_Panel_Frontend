import axios from "axios";
import nodemailer from "nodemailer";
import logger from "../utils/logger.js";
import dotenv from "dotenv";

dotenv.config();

class NotificationService {
    static async sendSlackNotification(message) {
        try {
            const webhookUrl = process.env.SLACK_WEBHOOK_URL;
            if (!webhookUrl) {
                logger.warn("Slack Webhook URL not configured.");
                return;
            }

            await axios.post(webhookUrl, { text: message });
            logger.info("Slack notification sent successfully.");
        } catch (error) {
            logger.error(`Failed to send Slack notification: ${error.message}`);
        }
    }

    static async sendEmailNotification(subject, text) {
        try {
            const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, ADMIN_EMAIL } = process.env;

            if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !ADMIN_EMAIL) {
                logger.warn("Email configuration missing in environment variables.");
                return;
            }

            const transporter = nodemailer.createTransport({
                host: SMTP_HOST,
                port: SMTP_PORT,
                auth: {
                    user: SMTP_USER,
                    pass: SMTP_PASS,
                },
            });

            await transporter.sendMail({
                from: '"Inventory System" <noreply@inventory.com>',
                to: ADMIN_EMAIL,
                subject: subject,
                text: text,
            });

            logger.info(`Email notification sent to ${ADMIN_EMAIL}`);
        } catch (error) {
            logger.error(`Failed to send email notification: ${error.message}`);
        }
    }

    static async notifyLowStock(productName, currentStock, minStockLevel) {
        const message = `🚨 *LOW STOCK ALERT* 🚨\nProduct: *${productName}*\nCurrent Stock: *${currentStock}*\nThreshold: *${minStockLevel}*\nPlease restock immediately.`;

        // Send Slack
        await this.sendSlackNotification(message);

        // Send Email
        const emailSubject = `Critical Stock Alert: ${productName}`;
        const emailText = `Product: ${productName}\nCurrent Stock: ${currentStock}\nThreshold: ${minStockLevel}\n\nThis is an automated alert from your Inventory Management System.`;
        await this.sendEmailNotification(emailSubject, emailText);
    }
}

export default NotificationService;
