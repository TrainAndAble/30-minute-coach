FROM node:22-alpine
WORKDIR /app
COPY package.json *.mjs ./
USER node
ENTRYPOINT ["node", "stdio.mjs"]
