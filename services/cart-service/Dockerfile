FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
RUN npm run build
ENV PORT=4003
EXPOSE 4003
CMD ["node", "dist/main.js"]
