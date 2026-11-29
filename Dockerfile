# Tiny static server: no build step, no secrets, no .env needed.
FROM nginx:1.27-alpine
COPY public/ /usr/share/nginx/html/
EXPOSE 80
