# Running Scheduler

This repo contains a full working project of a full stack web application (SQLite, Express.js, React, Node.js) for a Running Scheduler providing the following (main) features:
  - creating training schedules based on user preferences
  - logging performed runs by uploading .gpx files and extracting the relevant data
  - tracking of equipment (distance & time)
  - providing an overview of whole training blocks

Please note that this demo project serves as an experimenting field and as an setup for continued learning on developing React apps.

## Run with Docker

Create `be-running-scheduler/.env` (see below), then:

```sh
docker compose up --build -d
```

The app runs at http://localhost. The data is stored in the SQLite file `data/running-scheduler.db`, which is not in git. The `data` folder must belong to the user with the id 1000 (the `node` user in the container).

### Backup

Works while the app is running:

```sh
docker compose exec backend npm run db:backup
```

This writes a copy to `data/backups/`. Do not copy the database file itself while the app is running, as the latest changes can still be in the `-wal` file next to it.

## Development

Backend (`be-running-scheduler`), needs Node 24:

```sh
npm install
npm run dev
npm test
npm run db:generate   # after changing db/schema.ts: creates the SQL migration, applied on the next start
```

`.env`:

```sh
JWT_SECRET=*string for signing JSON Web Token*
PORT=*server port*
FRONTEND_URL=*url of frontend*
DATABASE_PATH=*optional, default: ./data/running-scheduler.db*
COOKIE_CROSS_SITE=*optional, true if frontend and backend run on different sites (needs https)*
```

Frontend (`fe-running-scheduler`), `npm install`, `npm run dev`, `npm test`. `.env`:

```sh
VITE_APP_RUNNING_SCHEDULER_API_URL=*url of backend server*
```

## Moving the data from the old MongoDB version

Needs `MONGO_URI` in `be-running-scheduler/.env`. MongoDB is only read.

```sh
cd be-running-scheduler && npm install
cd scripts/migrate-mongo && npm install
npm run export   # copies all collections to ./dump (contains personal data, not in git)
npm run audit    # reports oddities in the data
npm run import   # creates and verifies ./dump/running-scheduler.db
```

Use the new database, from the main folder. **This replaces the current data:**

```sh
docker compose down
rm -f data/running-scheduler.db*
cp be-running-scheduler/scripts/migrate-mongo/dump/running-scheduler.db data/
docker compose up --build -d
```
