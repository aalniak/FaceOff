# FaceOff

A two-player deduction game with 48 illustrated faces. The board is eight across by six down on desktop and six across by eight down on phones.

## Play

Run `npm ci` and `npm start` with Node.js 22. Open http://localhost:3000 for this computer. For two devices on the same trusted network, open the host's LAN address on port 3000 **before** clicking **Invite friend**. A localhost link only works on the host machine.

1. Open the root URL to make a room. Share its link with one friend. The first two browser profiles to join reserve the seats. Use an incognito window or another profile to test on one machine.
2. Choose and confirm a face privately. Both players can choose the same face.
3. The host starts. Ask a yes/no question out loud or in chat. Your opponent answers honestly. Tap faces to lock or unlock them on your own board. Press **End turn** when done. Chat never advances the turn.
4. Instead of asking, select **Make guess** and confirm a face. A wrong guess awards the round to the opponent. Both players can request a rematch. The starting player alternates.

Reopen the same room in the same browser profile to reconnect. Private locks survive refreshes in the same tab. Press F for fullscreen on supported browsers. Open the root URL for a fresh room if a player leaves permanently.

## Host on the internet

[Deploy to Render](https://render.com/deploy?repo=https://github.com/aalniak/FaceOff) using the included Blueprint. Connect the repository, review the free Frankfurt web service and deploy. Open the generated URL and click **Invite friend**. The free service can sleep when idle, clearing inactive rooms.

Deploy this directory to a Node web service with HTTPS, using `npm ci --omit=dev` for the build and `npm start` for startup. A Dockerfile is also included. Set PORT if your host uses a different port. Run one always-on instance because the server keeps rooms in memory. Open the public HTTPS URL and use **Invite friend**.

A restart clears all rooms. Rooms expire after two hours without requests. An open tab keeps polling. Each room retains its last 100 chat messages until rematch or expiry. Treat invite links as private. Anyone with the link can claim an unoccupied seat. For a public launch, configure request rate limits at the hosting proxy.

## Verification and credits

`npm test` runs a Playwright test using installed Chrome, starting a temporary server on port 4312. Screenshots go into output/.

[Avataaars by Pablo Stanley](https://avataaars.com/) via DiceBear, Lucide icons, Fredoka and Nunito. See NOTICE.txt for licenses.
