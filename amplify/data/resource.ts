import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

/**
 * Family health tracker schema. Every signed-in user in this app's user pool
 * (parent + son) shares the same data set, so authorization is simply
 * "any authenticated user".
 */
const schema = a
  .schema({
    Profile: a.model({
      firstName: a.string().required(),
      lastName: a.string(),
      dateOfBirth: a.date(), // age is computed from this so it never goes stale
      gender: a.string(),
      heightCm: a.float(), // canonical metric; UI converts for display
      weightKg: a.float(),
      units: a.string(), // 'imperial' | 'metric' display preference
    }),

    SleepEntry: a.model({
      date: a.date().required(), // the morning he woke up (YYYY-MM-DD)
      bedTime: a.string(), // "22:30" local
      wakeTime: a.string(), // "07:15" local
      hours: a.float(), // computed client-side, incl. across midnight
      quality: a.integer().required(), // 1-5
      wakeUps: a.integer(),
      notes: a.string(),
    }),

    EnergyEntry: a.model({
      timestamp: a.datetime().required(),
      level: a.integer().required(), // 1-5 battery scale
      context: a.enum(['general', 'before_exercise', 'after_exercise']),
      activity: a.string(), // what the exercise was
      notes: a.string(),
    }),

    SymptomEntry: a.model({
      timestamp: a.datetime().required(),
      type: a.enum([
        'bruise',
        'nosebleed',
        'bone_pain',
        'joint_pain',
        'headache',
        'fever',
        'pale',
        'other',
      ]),
      severity: a.integer().required(), // 1 mild, 2 medium, 3 bad
      location: a.string(), // where on the body
      notes: a.string(),
    }),

    FoodEntry: a.model({
      timestamp: a.datetime().required(),
      mealType: a.enum(['breakfast', 'lunch', 'dinner', 'snack']),
      description: a.string().required(),
      appetite: a.integer(), // 1 not hungry, 2 normal, 3 very hungry
    }),
  })
  .authorization((allow) => [allow.authenticated()]);

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
