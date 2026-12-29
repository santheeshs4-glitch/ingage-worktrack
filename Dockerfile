FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY backend ./backend
COPY frontend ./frontend
ENV NODE_ENV=production PORT=3000 DATA_DIR=/data TZ=Asia/Kolkata
VOLUME /data
EXPOSE 3000
CMD ["node","backend/server.js"]
