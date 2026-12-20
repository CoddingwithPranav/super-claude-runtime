# Public demo 

`sc demo` serves the dashboard over `demo/` (made-up data) with no scheduler, runner, gateway or
Claude; every non-GET request is refused (core/demo.go).

    cd core && GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build -o ../deploy/demo/sc .
    rsync -a deploy/demo/ demo server:sc-demo/   # sc, Dockerfile, compose.yaml + demo/
    ssh server 'cd sc-demo && docker compose up -d --build'
