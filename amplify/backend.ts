import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';

const backend = defineBackend({
  auth,
  data,
});

// Keep the family signed in for a year so a 13-year-old isn't fighting
// login screens every month (Cognito default is 30 days).
const { cfnResources } = backend.auth.resources;
cfnResources.cfnUserPoolClient.accessTokenValidity = 60; // minutes
cfnResources.cfnUserPoolClient.idTokenValidity = 60; // minutes
cfnResources.cfnUserPoolClient.refreshTokenValidity = 365; // days
cfnResources.cfnUserPoolClient.tokenValidityUnits = {
  accessToken: 'minutes',
  idToken: 'minutes',
  refreshToken: 'days',
};
