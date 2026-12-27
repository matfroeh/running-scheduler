FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
# All native packages ship binaries for Alpine, nothing has to be compiled
RUN npm ci --omit=dev --ignore-scripts
COPY . .
# The database volume takes over the owner of this folder
RUN mkdir -p data && chown node:node data
USER node
EXPOSE 3000
CMD ["node", "index.js"]
