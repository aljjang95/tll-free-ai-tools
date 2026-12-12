FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY glama.json ./
USER node
EXPOSE 8788
ENTRYPOINT ["node", "src/mcp-server.mjs"]
