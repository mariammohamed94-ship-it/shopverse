FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
RUN npm run build
ENV PORT=4004
EXPOSE 4004
CMD ["node", "dist/main.js"]
