FROM electronuserland/builder:latest

# Set working directory
WORKDIR /app

# Copy project files
COPY . .

# Clear the dist directory if it exists
RUN mkdir -p /app/dist && rm -rf /app/dist/*

# Install dependencies
RUN npm install --legacy-peer-deps

# Build the app for Linux
CMD ["npm", "run", "electron:build-linux"]