\# E-commerce REST API



Backend REST API built with \*\*Node.js\*\*, \*\*Express\*\*, and \*\*Neon PostgreSQL\*\*, tested with \*\*Postman\*\*.



\## Tech Stack

\- Node.js

\- Express.js

\- PostgreSQL (Neon)

\- pg (PostgreSQL client)

\- dotenv

\- cors

\- nodemon (development)



\## Project Structure



ecommerce-api/

├── src/

│ ├── config/

│ │ └── database.js

│ ├── controllers/

│ │ ├── productsController.js

│ │ ├── categoriesController.js

│ │ └── usersController.js

│ ├── routes/

│ │ ├── productsRoutes.js

│ │ ├── categoriesRoutes.js

│ │ └── usersRoutes.js

│ ├── middleware/

│ │ └── errorHandler.js

│ ├── app.js

│ └── server.js

├── .env

├── .env.example

├── .gitignore

├── package.json

└── README.md





\## Setup Instructions



1\. Clone/download the project folder (excluding `node\_modules` and `.env`).

2\. Install dependencies:

```bash

&#x20;  npm install

```

3\. Create a `.env` file in the root directory based on `.env.example`:



PORT=3000

DATABASE\_URL=your\_neon\_connection\_string\_here



4\. Run the project in development mode:

```bash

&#x20;  npm run dev

```

5\. The server will start on `http://localhost:3000`.



\## API Endpoints



\### Products

| Method | Endpoint | Description |

|--------|----------|-------------|

| GET | `/api/products` | List all products |

| GET | `/api/products/:id` | Get one product |

| POST | `/api/products` | Create a product |

| PUT | `/api/products/:id` | Update a product |

| PATCH | `/api/products/:id/deactivate` | Deactivate a product |



\### Categories

| Method | Endpoint | Description |

|--------|----------|-------------|

| GET | `/api/categories` | List all categories |

| GET | `/api/categories/:id` | Get one category |

| POST | `/api/categories` | Create a category |

| PUT | `/api/categories/:id` | Update a category |



\### Users

| Method | Endpoint | Description |

|--------|----------|-------------|

| GET | `/api/users` | List all users |

| GET | `/api/users/:id` | Get one user |

| POST | `/api/users` | Create a user |

| PATCH | `/api/users/:id/status` | Activate or deactivate a user |



\## Response Format

All responses follow a consistent JSON structure:

```json

{

&#x20; "success": true,

&#x20; "message": "Product created successfully",

&#x20; "data": { }

}

```



\## Testing

All endpoints were tested using Postman. The exported Postman Collection (`Ecommerce API.postman\_collection.json`) includes 16 test cases covering:

\- Successful GET/POST/PUT/PATCH requests

\- Validation errors (400)

\- Not found errors (404)

\- Duplicate value conflicts (409)

\- Unknown route handling (404)



\## Security Notes

\- The `.env` file (containing the real database credentials) is excluded from version control via `.gitignore`.

\- All SQL queries use parameterized statements (`$1`, `$2`, etc.) to prevent SQL injection.

