# Notes

Notes is a web app for saving notes and organizing files into folders. Create an account, search notes and files, and upload, preview, or download files.

## Features

- Register and sign in to a personal account.
- Create, browse, and delete notes.
- Create nested folders and organize uploaded files.
- Upload, preview supported file types, and download files.
- Search notes, files, and folders.

## Technologies

- **Frontend:** React 19, Vite 8, JavaScript
- **Backend:** Node.js, Express 5, JWT authentication
- **Database:** MongoDB 8 with Mongoose
- **File storage:** SeaweedFS S3 API, accessed through the MinIO JavaScript client
- **Local services:** Docker Compose

## Problem solved by my project 
Most of the notes and files application are online and require subscription like notion . In my project,users can just download and run this application offline, can make changes to match there needs without any subscription.
it is easy to use .
it is simple .


## How it fits together

The browser runs the React/Vite app on port `5173`. It sends API requests to the Express backend on port `5000`. The backend stores account, note, folder, and file metadata in MongoDB, and stores uploaded file contents through SeaweedFS's S3-compatible API.

```text
Browser (React + Vite :5173)
              |
              v
       Express API (:5000)
          /         \
         v           v
 MongoDB (:27017)  SeaweedFS S3 (:8333)
```

## Run Frigga on Windows

### 1. Install the prerequisites

Install:

- [Git for Windows](https://git-scm.com/download/win)
- [Node.js 22.13 or newer](https://nodejs.org/) (npm is included)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) with its Linux container engine

Open Docker Desktop and wait until it reports that the engine is running. Then open PowerShell.

### 2. Download the project

In PowerShell, run:

```powershell
git clone https://github.com/Legenhp/Project_Frigga.git
cd Project_Frigga
```

Alternatively, open the [GitHub repository](https://github.com/Legenhp/Project_Frigga), select **Code** > **Download ZIP**, and extract the archive. Open PowerShell in the extracted `Project_Frigga-main` folder. In either case, run the remaining commands from the project root.


### 4. Start the backend and its services

From the project root, run:

```powershell

docker compose up -d --build
docker compose ps
```

The first run downloads the MongoDB and SeaweedFS images and builds the backend image, so it may take a few minutes. The API should respond at <http://localhost:5000/> with a message that the backend is running.

### 5. Start the frontend

Open a second PowerShell window in the project root, then run:

```powershell
cd .\Project_Frigga
cd frontend\src
npm ci
npm run dev
```

Open the local URL printed by Vite, normally <http://localhost:5173/>. The frontend is in `frontend\src` (not the parent `frontend` folder). Its API URL defaults to `http://localhost:5000`, so no frontend environment file is needed for local use.

## Stop Frigga

- In the frontend PowerShell window, press **Ctrl+C** to stop Vite.
- From the project root, stop the Docker services with:

  ```powershell
  docker compose down
  ```

`docker compose down` keeps the MongoDB and SeaweedFS data volumes, so your local data remains for the next run. To permanently delete that data as well, use `docker compose down -v` from the project root.

## Troubleshooting

- **Docker command fails or cannot connect to the engine:** Start Docker Desktop, wait for the engine to finish starting, and retry.
- **Compose says `backend\.env` is missing:** Run the copy command in step 3 from the project root.
- **Node reports an unsupported version:** Install Node.js 22.13 or newer, open a fresh PowerShell window, and run `node -v`.
- **A port is already in use:** Stop the other program using the port. Frigga uses `27017` (MongoDB), `5000` (API), `5173` (Vite), `8333`, `8080`, and `9333` (SeaweedFS).
- **The page opens but API requests fail:** Check that Docker services are running with `docker compose ps`, then inspect backend output with `docker compose logs backend`.
- **The backend cannot connect to a service during startup:** Check service output with `docker compose logs db seaweedfs backend`. After resolving the reported issue, restart with `docker compose up -d`.

## Project layout

```text
backend\
  controller\          Express API routes
  database_config\     MongoDB and S3-compatible storage setup
  models\              MongoDB models
  services\            App logic
  middleware\          Authentication and upload middleware
  dockerfile           Backend image instructions
frontend\
  src\                 Vite app root (package.json, src\, public\)
docker-compose.yml     MongoDB, SeaweedFS, and backend services
```

## 1. Project name and description


**Notes — Notes and File Organizer**

A web app for creating notes and organizing files into folders, with account-based login.


## 2. Features and functionality


- Register and log in.
- Create, search, and delete notes.
- Create and browse nested folders.
- Upload, search, preview, download, and delete files.
- Search suggestions show the folder path for matching files and folders.
- Delete folders only when they’re empty.



##3 code 0
1 it helped in create the dockerfile docker compose
 2 Troubleshot Docker startup and backend connection issues.
3 helped in preparing  Docker and README instructions for running Frigga on another computer.
