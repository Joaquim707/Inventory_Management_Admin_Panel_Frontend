# Project Requirements Document

## 1. Project Overview

A production-grade Inventory Management System backend designed for high reliability, data integrity, and secure access.

## 2. Functional Requirements

### 2.1 User Management & Auth

- User registration with roles: `admin`, `manager`, `staff`.
- Secure password hashing using bcrypt.
- JWT-based authentication for all protected routes.
- Secure refresh token rotation via HttpOnly cookies.
- Support for multiple device logins per user.
- Rate limiting for API protection (Global & Auth specific).

### 2.2 Inventory Management

- **Products**: CRUD operations, SKU-based tracking, and category associations.
- **Categories**: Logical grouping of products.
- **Multi-Warehouse Tracking**: Manage stock across different physical locations.
- **Inter-Warehouse Transfers**: Move stock between warehouses with atomic session integrity.
- **Barcode/QR Scannability**: Generate and validate scannable metadata based on SKU.
- **Real-time Stock**: Automatic stock updates on every purchase and sale via atomic movements.
- **Granular Stock Alerts**: Define `minStockLevel` per warehouse for precise replenishment warnings.

### 2.3 Financial Logic

- **Weighted Average Costing (WAC)**: Recalculate average cost price on every stock inward (Purchase).
- **Stock Valuation**: Calculate the total asset value of current inventory based on WAC across all warehouses.

### 2.4 Transactional Integrity

- Use Mongoose Sessions for all inward/outward operations to prevent partial data updates.
- Prevent negative stock during sales operations at the warehouse level.

## 3. Non-Functional Requirements

### 3.1 Security

- Implement security headers via Helmet.
- Prevent parameter pollution and bulk data injection.
- Strict input validation using Zod.

### 3.2 Performance

- Database indexing on critical fields: SKU, Name, Category, Warehouse.
- Pagination for all listing APIs to handle large datasets.
- Optimized queries using MongoDB Aggregation for real-time joins.

### 3.3 Observability

- Structured logging with different levels (info, warn, error).
- Persistent log storage for error auditing.
- Centralized error handling providing clear feedback to clients.
- **System-wide Audit Logs**: Track changes to sensitive data (Who, When, What was changed).

## 4. Future Roadmap

- ABC Inventory Analysis (Intelligent Categorization).
- Predictive Stockout Alerts (Demand Forecasting).
- Low Stock Webhooks (Integration with Slack/WhatsApp).
- Landed Cost Management (Shipping/Duties integration).
- Batch and expiry date management.
- Multi-currency support.
