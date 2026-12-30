<div align="center">

<img src="public/logo.svg" width="96" alt="Dastak">

# Dastak

**A free, open-source Postman alternative that runs in your browser.**

### [▶ Try it online](https://YOUR-DASTAK.vercel.app)

**English** | [فارسی](./README.fa.md)

</div>

No sign-up, no installation, no paid plan. Your collections are saved in your own browser.

## Features

**Requests**
- GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS
- Query params, headers, JSON / text / urlencoded bodies
- Auth: Bearer, Basic, API Key, OAuth 2.0 (client credentials), inherited from collections
- Response status, time, size, headers and formatted body; request history

**Organize**
- Workspaces, collections, nested folders and search
- Drag and drop to reorder and move requests and folders
- Right-click menus for workspaces, collections, requests and environments

**Variables and scripts**
- Environments, globals and collection variables, with secrets and initial/current values
- `{{variable}}` highlighting with a hover popup showing its value and source
- Dynamic values such as `{{$timestamp}}`, `{{$guid}}`, `{{$randomInt}}`
- Pre-request and post-response scripts with a subset of the `pm` API, plus old `postman.*` syntax

**Import and export**
- Postman v2.1 collections, environments and globals
- Drop files anywhere on the page to import them
- Full workspace backup

**And more**
- Documentation wizard with PDF output
- JSON beautify and repair
- Light and dark themes, custom syntax colors, English and Persian (RTL)

## How to use
1. Click **Collection**, then right-click it and choose **Add request**. Or drop your Postman files on the page.
2. Enter a URL such as `{{baseUrl}}/users` and press **Send**.
3. To save a login token, add this under **post-response** (adjust the field name to your API):
   ```js
   pm.environment.set('token', pm.response.json().access_token);
   ```
4. Use `{{token}}` in the **auth** tab of other requests.

## Run it yourself
```bash
git clone https://github.com/USERNAME/dastak.git
cd dastak
npm install
npm run dev      # http://localhost:1379
```

### Docker
### Run the Docker image

```bash
docker run -d -p 1379:1379 alizamanian/dastak:latest
```

`http://localhost:1379`

No password needed. To test APIs on your own machine or network (use `host.docker.internal` instead of `localhost`), run it like this. Keep `127.0.0.1`, so only your computer can reach it:

```bash
docker run -d -p 127.0.0.1:1379:1379 -e PUBLIC_MODE=false -e NO_AUTH=true alizamanian/dastak:latest
```

### Docker Compose

```bash
cp .env.example .env   # DOMAIN, APP_USER, APP_PASSWORD
docker compose up -d --build
```

### Free hosting
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/USERNAME/dastak&env=PUBLIC_MODE)

Set `PUBLIC_MODE=true` to run without a password.

## Privacy and security
- Requests pass through the server running Dastak, so its owner can see them. Do not send real secrets through an instance you do not trust.
- Tokens and secrets are stored unencrypted in your browser.
- A public instance cannot reach `localhost` or private networks, does not follow redirects, and has no rate limit.

## Not supported yet
File uploads (form-data), GraphQL, WebSocket, Authorization Code flow, Collection Runner, `pm.sendRequest`, team sync.

## License
[MIT](./LICENSE): free to use, change and share. Contributions are welcome.

<sub>Dastak is an independent project and is not affiliated with Postman.</sub>
