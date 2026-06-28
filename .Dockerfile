# Base environment orchestration runtime profile
FROM node:20-alpine

# Workspace directory deployment target mapping
WORKDIR /app

# Isolation configurations for packages caching optimization
COPY package*.json ./
RUN npm install --production

# Target payload bundle synchronization
COPY . .

# Exposed routing port specifications
EXPOSE 8080
ENV PORT=8080

# Primary operational boot vector allocation
CMD ["node", "server.js"]