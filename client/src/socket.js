/* // client/src/socket.js
import { io } from "socket.io-client";

const SERVER = "http://localhost:5000"; // change if needed
const socket = io(SERVER, { autoConnect: true });

export default socket;
 */
import { io } from "socket.io-client";

const socket = io("http://10.236.181.81:5000", {
  withCredentials: true,
});

export default socket;
