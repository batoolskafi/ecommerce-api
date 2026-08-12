// Task 12: any undefined endpoint ends here.
// The message does not reveal which routes do exist.
const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found'
  });
};

module.exports = notFound;
