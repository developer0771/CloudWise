import { createServer } from 'node:http'
import { handle } from './handler.js'
const port = Number(process.env.PORT || 3080)
createServer(handle).listen(port, '127.0.0.1', () =>
  console.log('CloudWise at http://127.0.0.1:' + port),
)
