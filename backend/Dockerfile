FROM golang:1.25.5-alpine AS build
WORKDIR /src
COPY go.* ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -o /server .
FROM alpine:3.23.2
COPY --from=build /server /server
CMD ["/server"]
