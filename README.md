# Simple Inventory Management App

A cross-platform inventory management application built with **React Native, TypeScript, Expo, and SQLite**. It helps small businesses manage products, monitor stock levels, track inventory transactions, record customer sales, and analyze financial performance through a simple mobile interface.

The application uses a local SQLite database to store inventory and business records directly on the device.

## Features

### 1. Dashboard
- Overview of total products and inventory statistics.
- Monitor in-stock, low-stock, and out-of-stock products.
- View recent inventory transactions.
- Monthly best-selling products.
- Inventory insights and financial analytics.

### 2. Product Management
- Add, edit, view, and delete products.
- Manage product names, categories, selling prices, and purchase costs.
- Track available quantities.
- Configure low-stock thresholds.
- Search and filter products.

### 3. Stock Management
- **Stock In:** Add new quantities to existing inventory.
- **Direct Stock Out:** Record stock removal with selling price and purchase cost.
- **Stock Damage:** Record damaged or expired products.
- Track previous and updated stock quantities.
- Maintain a transaction history.
- Prevent stock quantities from becoming negative.

### 4. Customer Management
- Add, update, and delete customer records.
- Store customer names, phone numbers, addresses, and email addresses.
- View individual customer profiles.
- Track customer purchase history and outstanding dues.

### 5. Sales & Payment Management
- Record customer sales.
- Automatically calculate total sale amounts.
- Update product stock after a sale.
- Record partial and full payments.
- Track remaining customer dues.
- Maintain payment history.

### 6. Financial Analytics
- View monthly revenue and cost summaries.
- Calculate profit when purchase cost information is available.
- Identify monthly best-selling products.
- View revenue trends.
- Track sales quantities and transaction counts.

### 7. Local Database
- SQLite-based local data persistence.
- Store products, customers, stock transactions, sales, and payments.
- Use database transactions for important inventory and sales operations.
- Maintain records without requiring a remote database server.

## Technology Stack

| Technology | Purpose |
|---|---|
| React Native | Cross-platform mobile development |
| TypeScript | Type-safe application development |
| Expo | Development and build tooling |
| Expo Router | File-based navigation |
| Expo SQLite | Local database management |
| React Hooks & Context API | State management |
| React Native SVG | Graphical components and visualizations |

## Project Structure

```text
simple-inventory-management-app/
│
├── app/                  # Application screens and navigation
├── assets/               # Images, icons, and other assets
├── components/           # Reusable UI components
├── constants/            # Application constants
├── context/              # Global state management
├── data/                 # Initial and mock data
├── database/             # SQLite setup and repositories
├── types/                # TypeScript type definitions
├── utils/                # Helper functions and utilities
│
├── app.json              # Expo configuration
├── package.json          # Dependencies and scripts
├── tsconfig.json         # TypeScript configuration
└── README.md
```

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- Expo development environment
- Android Studio (for Android development)
- Xcode (for iOS development on macOS)

### 1. Clone the Repository

```bash
git clone https://github.com/AnoyKhan/simple-inventory-management-app.git
```

### 2. Navigate to the Project

```bash
cd simple-inventory-management-app
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Development Server

```bash
npx expo start
```

### 5. Run on a Platform

For Android:

```bash
npx expo run:android
```

For iOS:

```bash
npx expo run:ios
```

For Web:

```bash
npx expo start --web
```

## Database Overview

The application uses **SQLite** for local data storage.

The main database entities include:

- `products` — Product information, prices, purchase costs, and stock quantities.
- `stock_transactions` — Stock-in, stock-out, and damage records.
- `customers` — Customer information.
- `customer_purchases` — Customer sales and purchase details.
- `customer_payments` — Payment records associated with customer purchases.

Important inventory and sales operations use SQLite transactions to help maintain data consistency.

## Application Architecture

The application follows a component-based architecture:

- **Screens:** Handle user interactions and navigation.
- **Components:** Provide reusable interface elements.
- **Context API:** Shares inventory and customer data across screens.
- **Repositories:** Handle database queries and business operations.
- **Types:** Define structured TypeScript data models.
- **Utilities:** Provide reusable helper functions.

## Important Notes

- Application data is stored locally on the device.
- No cloud synchronization or remote backend is currently configured.
- Data availability depends on the local application database.
- Financial profit calculations require available purchase-cost information.

## Future Improvements

Potential future enhancements include:

- Cloud database integration and data synchronization.
- User authentication and role-based access.
- Data backup and restore.
- Export inventory and financial reports as PDF or Excel.
- Barcode and QR code scanning.
- Advanced reporting and analytics.

## Contributors

Developed as a group Software Development Project.

| Name | Student ID | Responsibility |
|---|---|---|
| Md. Sakib Khan Anoy | 20244203066 | Project Leader |
| Farhan Bin Nishat | 20244203059 | Co-Leader |
| Afrin Nahar Bristy | 20244203074 | Team Member |
| Muhit Khan | 20244203073 | Team Member |
| Mehedi Hasan | 20244203064 | Team Member |
| Md. Asiful Islam Asif | 20244203125 | Team Member |

**Section:** 47/3

## License

This project is licensed under the [MIT License](LICENSE).

---

**Repository:** [AnoyKhan/simple-inventory-management-app](https://github.com/AnoyKhan/simple-inventory-management-app)

**Built with React Native, TypeScript, Expo, and SQLite.**
