# Google Home Circadian Studio

Build smooth light automations for the [Google Home Script Editor](https://home.google.com/). Set color and brightness keyframes, preview the fade, then copy the YAML.

**Live:** https://hyldmo.github.io/google-home-circadian/

## Features

- **Presets:** _Evening wind-down_ (daylight to red, 17:00 to 23:00) and _Sunrise wake-up_ (2200K at 1% to 5000K at 100%, 06:30 to 07:00 on weekdays). A preset sets all keyframes and settings.
- **Keyframes:** color in Kelvin, hex RGB or a Google Home named color, plus brightness. Start and end follow the schedule. The keyframes between them scale when you change the range.
- **Steps:** 10, 30, 60, 120, 360 or a custom number, spread evenly over the range (at most one per second). Linear, ease in-out or exponential dimming.
- **YAML format:**
  - _One automation per step:_ each step has its own `time.schedule` starter. The optional `device.state.OnOff` condition is checked at every step.
  - _Single run with delays:_ one starter, then `time.delay` between steps.
- **Import:** each script keeps its full settings as JSON in a comment at the top (`# google-home-circadian: {...}`). Paste the script or choose its file under **Import** to edit it again.
- Weekday filter, skip-unchanged-steps (compact YAML), live preview with playback, copy and download.

## Use it

1. Pick a preset or set your own keyframes.
2. Set **Device name** to the exact name of your light in Google Home.
3. Copy the YAML. In the Google Home web app (home.google.com), create an automation in the Script editor and paste it.

## Develop

```sh
yarn install
yarn dev        # http://localhost:5173
yarn check      # lint, typecheck, tests
```

Pushes to `main` deploy to GitHub Pages.

## License

MIT
