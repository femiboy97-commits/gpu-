# MyKiwi website + dashboard. Build: docker build -t mykiwi-site mybrowser/
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000
RUN apk add --no-cache zip
COPY package.json ./
COPY server ./server
COPY site ./site
COPY extension ./extension
RUN npm run zip:extension && addgroup -S app && adduser -S app -G app && chown -R app:app /app
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:3000/healthz || exit 1
CMD ["node", "server/server.js"]
