# The site in a container: nothing but the one program (made before by tools/build.sh), not even a shell.
FROM scratch
ARG VERSION=dev
LABEL org.opencontainers.image.title="wusel-site" \
      org.opencontainers.image.version=$VERSION \
      org.opencontainers.image.source="https://github.com/wusel-engine/website" \
      org.opencontainers.image.licenses="GPL-3.0-or-later"
COPY dist/wusel-site /wusel-site
USER 10001:10001
ENV SITE_LISTEN=0.0.0.0:8620
EXPOSE 8620
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --start-interval=1s CMD ["/wusel-site", "--health"]
ENTRYPOINT ["/wusel-site"]
