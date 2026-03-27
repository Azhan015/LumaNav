FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY lumanav_server.js ./
EXPOSE 3001
CMD ["node","lumanav_server.js"]
