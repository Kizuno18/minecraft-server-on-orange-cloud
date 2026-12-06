import { Task } from "@sshkeda/task";

import { verifyHandshakeValidation } from "../tests/index.ts";

export default Task.make({
  name: "protocol-test",
  run: verifyHandshakeValidation,
  timeout: "30 seconds",
});
