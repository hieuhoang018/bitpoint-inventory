# How to setup test database for BitPoint locally.

#### Install PSQL to your local computer.

#### Run PSQL shell and login as superuser (user name for superuser is postgres by default, depending on how you set it up). Alternatively run ´psql -U postgres´ to run the command-line client from terminal.

## Create .env and .env.test files

These must be in the file for database connection.

For .env


    DB_USER=postgres
    DB_HOST=localhost
    DB_NAME=bitpoint
    DB_PASSWORD=your_password
    DB_PORT=5432

For .env.test

    DB_USER=postgres
    DB_HOST=localhost
    DB_NAME=bitpoint_test
    DB_PASSWORD=your_password
    DB_PORT=5432


### Note
DB_PASSWORD is the password that belongs to the DB_USER.

postgres is the default superuser. You may change this to be something else.

## Create a new database

#### Run:

`CREATE DATABASE bitpoint_test;`

## Connect to the database

#### From the terminal:

`psql -U postgres -d bitpoint_test`

#### OR if running PSQL shell:

`\c bitpoint_test`

## Execute table creation statements from table_creation.sql

## Execute test data queries from test_data.sql

### Note
If the tables have been previously populated and have had data, the ID's may no longer start from ´1´. In this case the ID's need to be reset or the tables recreated before adding new data.


# Using test database for unit / integration testing

#### Run:

`npm run dev:test`