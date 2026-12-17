FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY server.js portraits.js index.html style.css app.js NOTICE.txt ./
USER node
EXPOSE 3000
CMD ["node", "server.js"]
