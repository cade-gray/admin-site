# syntax=docker/dockerfile:1

FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci
COPY . .
# Public build-time config only; never a secret. Anything in a Vite bundle is
# readable by every visitor.
ARG VITE_API_URL
ARG VITE_JOKEDLE_API_URL
ARG VITE_LOGIN_URL
ENV VITE_API_URL=$VITE_API_URL \
    VITE_JOKEDLE_API_URL=$VITE_JOKEDLE_API_URL \
    VITE_LOGIN_URL=$VITE_LOGIN_URL
RUN npm run build

FROM nginx:stable-alpine AS runner
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
