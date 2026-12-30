function check(condition, status, message) {
  if (!condition) throw Object.assign(new Error(message), { status, public: true })
}
function send(res, data, status = 200) {
  return res.status(status).json({ data })
}
module.exports = { check, send }
