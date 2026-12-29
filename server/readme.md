# 📦 Warehouse Dashboard

An inventory dashboard for a hat warehouse. It tracks stock, tells you **when to reorder** and **which items sell slowly**, and keeps a full history of every stock movement.


## Features

- Login with JWT and two roles: **admin** (manages products) and **staff** (records movements)
- Dashboard cards: products, units in stock, stock value, items to reorder, slow movers
- Products table with search, colored status badges and a suggested order quantity
- Record stock movements: IN (received), OUT (sold or shipped), ADJUST (correction)
- Movement history
- Business rule: stock can never go below zero

## How the stock logic works

Stock is **never edited directly**. It is always the sum of the movements, calculated with a MongoDB aggregation. This keeps a full history and makes the numbers trustworthy.

For each product the server calculates:

- **Average daily sales** = units sold in the last 30 days ÷ 30
- **Days left** = current stock ÷ average daily sales
- **Order now** if days left is shorter than the supplier lead time + 3 safety days, or stock is under the minimum
- **Suggested order** = enough to cover lead time, safety days and 14 extra days of sales, minus current stock
- **Slow mover** if stock would last more than 90 days, or there were no sales in 60 days

The calculation is a pure function (`analyzeProduct`) covered by automated tests.

## Tech stack

- **Front end:** HTML, CSS, vanilla JavaScript with a small state store (`state`, `setState`, `subscribe`)
- **Back end:** Node.js, Express
- **Database:** MongoDB Atlas with Mongoose
- **Auth:** JSON Web Tokens, bcryptjs
- **Tests:** Jest

## API endpoints

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | /api/auth/register | Create an account (the first user becomes admin) | Public |
| POST | /api/auth/login | Get a token | Public |
| GET | /api/products | List products, optional `?search=` | Logged in |
| GET | /api/products/overview | Products with stock analysis and summary | Logged in |
| POST | /api/products | Create a product | Admin |
| PUT | /api/products/:id | Update a product | Admin |
| DELETE | /api/products/:id | Delete a product | Admin |
| POST | /api/movements | Record IN, OUT or ADJUST | Logged in |
| GET | /api/movements | Movement history | Logged in |

## Run it locally

1. Clone the repo and install the server dependencies:
   ```
   cd server
   npm install
   ```
2. Create `server/.env` (see `.env.example`) with your MongoDB connection string and a JWT secret.
3. Start the server:
   ```
   npm run dev
   ```
4. Open `client/index.html` in your browser.
5. Register the first user. It becomes the admin.

## Run the tests

```
cd server
npm test
```

## What I learned

- Modeling data in MongoDB and using aggregation pipelines
- Designing an event-style inventory (movements instead of editable stock)
- Role-based access control with JWT middleware
- Managing front end state without a framework
- Writing unit tests for business logic

## What I would improve

- Charts for weekly sales and top sellers
- Edit and delete products from the page
- Pagination for large catalogs
- Move the front end to React