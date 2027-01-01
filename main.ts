const MATRIX_LOAD_PIN: DigitalPin = DigitalPin.P16;
const MATRIX_INPUT_PIN: DigitalPin = DigitalPin.P15;
const MATRIX_UNUSED_PIN: DigitalPin = DigitalPin.P14;
const MATRIX_CLOCK_PIN: DigitalPin = DigitalPin.P13;

const JOYSTICK_X_PIN: AnalogPin = AnalogPin.P0;
const JOYSTICK_Y_PIN: AnalogPin = AnalogPin.P2;

function getRandomIntInclusive(min: number,  max: number) {
  min = Math.ceil(min);
  max = Math.floor(max);
  return Math.floor(Math.random() * (max - min + 1) + min); //The maximum is inclusive and the minimum is inclusive
}

Joystick.init(JOYSTICK_X_PIN, JOYSTICK_Y_PIN);
Display.init(MATRIX_LOAD_PIN, MATRIX_INPUT_PIN, MATRIX_UNUSED_PIN, MATRIX_CLOCK_PIN);

let manager = new GameManager();

basic.forever(() => {
    manager.nextIteration();
});