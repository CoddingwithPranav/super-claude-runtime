# super-claude public demo: the dashboard over a dummy workspace, nothing else.
# Build context: a folder holding the linux/arm64 `sc` binary and demo/.
FROM gcr.io/distroless/static-debian12:nonroot
COPY sc /sc
COPY --chown=65532:65532 demo /demo
ENV SC_ROOT=/demo SC_ADDR=0.0.0.0:7777
USER 65532:65532
EXPOSE 7777
ENTRYPOINT ["/sc", "demo"]
