FROM node:22-slim
RUN apt-get update && apt-get install -y openssl
WORKDIR /app
COPY . .
RUN npm install && npx prisma generate && npm run build -w api
CMD ["sh","-c","npm run migrate && npm start -w api"]
