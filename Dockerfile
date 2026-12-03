FROM node AS Stage1

WORKDIR "/app"
copy . .

RUN npm install
RUN npm run build


from node as stage2
workdir "/app"

copy --from=Stage1 /app/.output .

CMD ["node", "/app/server/index.mjs"]
