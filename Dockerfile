FROM alpine:3.22
RUN --mount=type=secret,id=trusted_ca,target=/etc/ssl/certs/ca-certificates.crt apk add --no-cache apache2 php84-apache2 php84-pdo_sqlite php84-session php84-fileinfo php84-ctype php84-openssl php84-iconv php84-tokenizer \
 && sed -i -e 's/^#LoadModule rewrite_module/LoadModule rewrite_module/' -e 's/^#LoadModule headers_module/LoadModule headers_module/' /etc/apache2/httpd.conf \
 && mkdir -p /run/apache2 /data && chown apache:apache /data \
 && printf '\n<Directory "/var/www/localhost/htdocs">\nAllowOverride All\n</Directory>\nPassEnv JQUIZ_DATA PUBLIC_URL ADMIN_KEY ADMIN_EMAIL\n' >> /etc/apache2/httpd.conf
ENV JQUIZ_DATA=/data
COPY apps/web/out/ /var/www/localhost/htdocs/
RUN chmod -R a+rX /var/www/localhost/htdocs
VOLUME /data
EXPOSE 80
HEALTHCHECK CMD wget -Y off -qO- 'http://127.0.0.1/api/v1.php?health' | grep -q '"ok":true'
CMD ["httpd","-D","FOREGROUND"]
