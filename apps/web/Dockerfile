FROM node:22-slim
WORKDIR /app
COPY . .
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN npm install && npm run build -w web
CMD ["npm","start","-w","web"]
