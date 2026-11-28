FROM node:24-alpine AS build
WORKDIR /app
COPY fe-running-scheduler/package*.json ./
RUN npm ci
COPY fe-running-scheduler/ .
ARG VITE_APP_RUNNING_SCHEDULER_API_URL
ENV VITE_APP_RUNNING_SCHEDULER_API_URL=$VITE_APP_RUNNING_SCHEDULER_API_URL
RUN npm run build

FROM nginx:stable-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx/default.conf /etc/nginx/conf.d/default.conf