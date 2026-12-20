FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
RUN npm run build
ENV PORT=4002
EXPOSE 4002
CMD ["node", "dist/main.js"]
