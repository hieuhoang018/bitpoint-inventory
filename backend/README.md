# Backend

The backend is a REST API built with **Node.js, Express and TypeScript**.

## Getting started

### 1. Environment configuration

The backend uses environment variables for database connections and file storage paths.

Create two environment files in the `backend` directory:

- `.env` – used for local development and running the application against the development database.
- `.env.test` – used when running tests against a separate test database.

Both files should contain the database connection details and the paths used for image and log storage.

**Example `.env`:**

```env
DB_USER=bitpoint_user
DB_HOST=localhost
DB_NAME=bitpoint
DB_PASSWORD=your_password
DB_PORT=5432

IMAGES_FOLDER_PATH=/absolute/path/to/BitPoint/images
LOG_FOLDER_PATH=/absolute/path/to/BitPoint/logs
```

**Example `.env.test`:**

```env
DB_USER=bitpoint_test_user
DB_HOST=localhost
DB_NAME=bitpoint_test
DB_PASSWORD=your_test_password
DB_PORT=5432

IMAGES_FOLDER_PATH=/absolute/path/to/BitPoint/test-images
LOG_FOLDER_PATH=/absolute/path/to/BitPoint/test-logs
```

Use absolute paths for both folder variables.

Save both files in the `backend` directory.

**Important:** Environment files contain database credentials and must not be committed to Git. Ensure they are included in `.gitignore`.

### 2. Database configuration

The database environment variables are:

| Variable      | Description                            |
| ------------- | -------------------------------------- |
| `DB_USER`     | PostgreSQL user used by the backend    |
| `DB_HOST`     | Database server hostname or IP address |
| `DB_NAME`     | Database name                          |
| `DB_PASSWORD` | Password belonging to `DB_USER`        |
| `DB_PORT`     | PostgreSQL port, normally `5432`       |

The examples use separate database users and databases for development and testing.

Avoid using the default PostgreSQL superuser (`postgres`) for normal application connections. Instead, create a dedicated database user with the necessary permissions.

### 3. Image and log storage

The backend stores uploaded images and application logs outside the database. The directories specified by IMAGES_FOLDER_PATH and LOG_FOLDER_PATH must exist before starting the backend.

The storage locations are configured using:

- `IMAGES_FOLDER_PATH`
- `LOG_FOLDER_PATH`

The production Linux server uses the following directories:

| Purpose | Production path            |
| ------- | -------------------------- |
| Images  | `/var/lib/bitpoint/images` |
| Logs    | `/var/log/bitpoint`        |

The application must have permission to read and write to these directories.

### 4. Running the backend

The following npm scripts are available in `package.json`:

| Command              | Description                                                             |
| -------------------- | ----------------------------------------------------------------------- |
| `npm run dev`        | Starts the development server using `.env`. Watches for source changes. |
| `npm run dev:test`   | Starts the server using `.env.test`.                                    |
| `npm run build`      | Compiles TypeScript into JavaScript in the `dist` directory.            |
| `npm start`          | Starts the compiled application using `.env`.                           |
| `npm run typecheck`  | Checks TypeScript types without generating compiled files.              |
| `npm test`           | Resets the test database and runs the test suite.                       |
| `npm run test:reset` | Resets the test database independently.                                 |

**Local development:**

```bash
npm run dev
```

**Development using test environment variables:**

```bash
npm run dev:test
```

**Build and start the application:**

```bash
npm run build
npm start
```

### 5. Running tests

Run the test suite using:

```bash
npm test
```

The test command automatically resets the test database before running the tests.

If a test run fails, the database may contain leftover test data. In that case, manually reset it before the next test run:

```bash
npm run test:reset
```

**Important:** The reset operation removes existing data from the test database. Never configure `.env.test` to point to a production or development database.

### 6. Production configuration

The production environment uses the same environment variables as local development, but with production-specific values.

Configure the database credentials, image directory and log directory on the production Linux server.

Production environment files must be stored securely, with restricted file permissions, and must never be committed to Git.

For production: `npm run build` compiles to `dist/`, then `npm start` runs it.

## Structure

```
tsconfig.json        # TypeScript compiler settings
src/
  server.ts          # entry point, starts the HTTP server
  app.ts             # Express app: middleware and route registration
  routes/            # one file per resource (e.g. health.ts, items.ts)
```

## Endpoints

| Method | Path                  | Description                                |
| ------ | --------------------- | ------------------------------------------ |
| GET    | `/api/health`         | Health check                               |
| GET    | `/api/items`          | Item list; supports search and pagination  |
| GET    | `/api/warehouses`     | Warehouse list; supports pagination        |
| GET    | `/api/warehouses/:id` | Warehouse detail                           |
| POST   | `/api/warehouses`     | Create using required name/location        |
| PATCH  | `/api/warehouses/:id` | Update changed name/location fields        |
| DELETE | `/api/warehouses/:id` | Delete; referenced warehouses are rejected |

### Pagination

`GET /api/items` and `GET /api/warehouses` accept optional `page` and `limit` query parameters.

| Parameter | Default | Allowed values                |
| --------- | ------- | ----------------------------- |
| `page`    | `1`     | Positive integer              |
| `limit`   | `20`    | Integer between `1` and `100` |

- If neither parameter is given, the full list is returned.
- If only one is given, the other uses its default.
- The response body is always an array. A page past the end returns `[]`.
- Paginated responses include an `X-Total-Count` header with the total number of matching records across all pages. For items, this respects any search parameter.
- Invalid values return `400 Bad Request`.

```http
GET /api/items?searchByName=Dell&page=1&limit=10

HTTP/1.1 200 OK
X-Total-Count: 1
```

## Tests

Run tests with the command in `backend` directory:

```sh
npm run test
```

This runs the database reset script `reset_test_db.ts` before each test run so the database state is always the same before each test run and then executes the unit tests in `test` directory.

If only the database reset is required, run only the command below. The reset will drop the data from the tables, restarts the identity sequence and inserts the data from `test_data.sql` into the tables.

```sh
npm run test:reset
```
