# Getting Started with your Dynatrace App

This project was bootstrapped with Dynatrace App Toolkit.

It uses React in combination with TypeScript, to provide great developer experience.

## Available Scripts

After clone the project directory, you can run below command to start:

### `npm install`

Runs `npm install` to download modules and libraries required for the app to run.

### `Update the app.config.json`

Specified the environment/Tenant ID in the `app.config.json`.

```{
  "$schema": "./.dt-app/app.config.schema.json",
  "environmentUrl": "https:///<TENANT_ID>.apps.dynatrace.com/",
  "app": {
    "name": "JMeter Perf Test",
    "version": "0.0.1",`
    ...
  ```

  update the EnvironmentURL TENANT_ID and version.
  
### `npx dt-app dev`

Builds the app and deploys as dev to test and see if all component and function are working`.

### `npm run deploy 2>&1 | tail -8`

Deploy the the apps into the tenant.

## Learn more

You can find more information on how to use all the features of the new Dynatrace Platform in [Dynatrace Developer](https://dt-url.net/developers).

To learn React, check out the [React documentation](https://reactjs.org/).
