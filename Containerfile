FROM docker.io/library/node:22-bookworm-slim
WORKDIR /app
RUN sed -i -e 's|https://deb.debian.org|http://mirror.sg.gs|g' -e 's|http://deb.debian.org|http://mirror.sg.gs|g' /etc/apt/sources.list.d/debian.sources && apt-get update && apt-get install -y --no-install-recommends ca-certificates python3 make g++ && update-ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package.json ./
RUN npm install --omit=dev
COPY backend ./backend
COPY frontend/package.json ./frontend/package.json
RUN npm --prefix frontend install
COPY frontend ./frontend
RUN npm --prefix frontend run build
RUN mkdir -p /app/data/database /app/data/backups /app/data/uploads/materials
ENV NODE_ENV=production
EXPOSE 8080
CMD ["npm", "start"]
