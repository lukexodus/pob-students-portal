import passwordValidator from "password-validator";

let schema = new passwordValidator();

schema
  .is()
  .min(8)
  .is()
  .max(100)
  .has()
  .uppercase()
  .has()
  .lowercase()
  .has()
  .not()
  .spaces();

// console.log(schema.validate("happyBirthday", { details: true }));
