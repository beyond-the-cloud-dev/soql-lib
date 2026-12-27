/**
 * @description Tests for the SOQLConnector class.
 * Copyright (c) 2026 Beyond The Cloud Sp. z o.o. (BeyondTheCloud.Dev)
 * Licensed under the MIT License (https://github.com/beyond-the-cloud-dev/soql-lib/blob/main/LICENSE)
 *
 * v6.15.0
 *
 * PMD False Positives:
 * - ApexUnitTestClassShouldHaveRunAs: The lib does not branch on the running user, so running as one proves nothing
 * - ApexDoc: The test selectors are self-documented.
 **/
@SuppressWarnings('PMD.ApexUnitTestClassShouldHaveRunAs,PMD.ApexDoc')
@IsTest(IsParallel=true)
private class SOQLConnector_Test {
    @IsTest
    static void markedAsConnector() {
        // Test
        Callable connector = callable();

        // Verify
        Assert.isInstanceOfType(connector, SOQL.Connector.class, 'SOQLConnector should be marked with the SOQL.Connector interface.');
    }

    @IsTest
    static void describe() {
        // Test
        Map<String, Object> result = call('describe', null);

        // Verify
        Assert.isTrue(Pattern.matches('\\d+\\.\\d+\\.\\d+', (String) result.get('version')), 'The version should be MAJOR.MINOR.PATCH.');
        Assert.areEqual(
            new List<Object>{ 'describe', 'describeSelectors', 'describeCachedSelectors', 'describeLogger' },
            result.get('actions'),
            'The actions should match the expected ones.'
        );
        Assert.areEqual(SOQL.class.getName().removeEnd('SOQL').removeEnd('.'), result.get('namespace'), 'The namespace should be the one SOQL Lib runs in.');
    }

    @IsTest
    static void describeWithUnknownArguments() {
        // Test
        Map<String, Object> result = call('describe', new Map<String, Object>{ 'addedInALaterVersion' => true });

        // Verify
        Assert.areEqual(call('describe', null), result, 'Unknown arguments should be ignored.');
    }

    @IsTest
    static void unknownActionException() {
        // Setup
        Exception callableException = null;

        // Test
        try {
            callable().call('deleteEverything', null);
        } catch (Exception e) {
            callableException = e;
        }

        // Verify
        Assert.areEqual(
            'SOQLConnector does not know action "deleteEverything". Known actions: describe, describeSelectors, describeCachedSelectors, describeLogger',
            callableException.getMessage(),
            'The exception message should match the expected one.'
        );
    }

    @IsTest
    static void describeSelectors() {
        // Setup
        SOQL.mock(ApexTypeImplementor.SObjectType).thenReturn(implementorsOf(new List<String>{ 'SOQLConnector_Test.SOQL_Account', 'SOQLConnector_Test.SOQL_Contact' }));

        // Test
        Map<String, Object> result = call('describeSelectors', null);

        // Verify
        Assert.areEqual(
            new Map<String, Object>{
                SOQL_Account.class.getName() => new Map<String, Object>{
                    'sObjectType' => 'Account',
                    'accessLevel' => 'USER_MODE',
                    'sharingMode' => 'INHERITED_SHARING',
                    'defaultFields' => new List<Object>{ 'Name' }
                },
                SOQL_Contact.class.getName() => new Map<String, Object>{
                    'sObjectType' => 'Contact',
                    'accessLevel' => 'SYSTEM_MODE',
                    'sharingMode' => 'WITHOUT_SHARING',
                    'defaultFields' => new List<Object>{ 'LastName' }
                }
            },
            result.get('selectorNameToInfo'),
            'The query info of each selector should match the expected one.'
        );
        Assert.areEqual(new Map<String, Object>(), result.get('selectorNameToSkipReason'), 'No selector should be skipped.');
    }

    @IsTest
    static void describeSelectorsWithFailingSelector() {
        // Setup
        SOQL.mock(ApexTypeImplementor.SObjectType).thenReturn(implementorsOf(new List<String>{ 'SOQLConnector_Test.SOQL_Opportunity', 'SOQLConnector_Test.SOQL_Account' }));

        // Test
        Map<String, Object> result = call('describeSelectors', null);

        // Verify
        Map<String, Object> selectorNameToSkipReason = (Map<String, Object>) result.get('selectorNameToSkipReason');
        Map<String, Object> selectorNameToInfo = (Map<String, Object>) result.get('selectorNameToInfo');

        Assert.areEqual(
            'The selector could not be built: System.IllegalArgumentException: The selector broke while building its query',
            selectorNameToSkipReason.get(SOQL_Opportunity.class.getName()),
            'The skip reason should match the expected one.'
        );
        Assert.areEqual(new Set<String>{ SOQL_Account.class.getName() }, selectorNameToInfo.keySet(), 'The other selectors should be described.');
    }

    @IsTest
    static void describeSelectorsNotMocked() {
        // Test
        Map<String, Object> result = call('describeSelectors', null);

        // Verify
        Assert.areEqual(new Set<String>{ 'selectorNameToInfo', 'selectorNameToSkipReason' }, result.keySet(), 'The ApexTypeImplementor query should run.');
    }

    @IsTest
    static void describeCachedSelectors() {
        // Setup
        SOQL.mock(ApexTypeImplementor.SObjectType).thenReturn(implementorsOf(new List<String>{ 'SOQLConnector_Test.SOQL_CachedProfile', 'SOQLConnector_Test.SOQL_CachedUser' }));

        // Test
        Map<String, Object> result = call('describeCachedSelectors', null);

        // Verify
        Assert.areEqual(
            new Map<String, Object>{
                SOQL_CachedProfile.class.getName() => new Map<String, Object>{
                    'sObjectType' => 'Profile',
                    'cacheStorage' => 'APEX_TRANSACTION',
                    'maxHoursWithoutRefresh' => 48,
                    'defaultFields' => new List<Object>{ 'Id', 'Name' }
                },
                SOQL_CachedUser.class.getName() => new Map<String, Object>{
                    'sObjectType' => 'User',
                    'cacheStorage' => 'ORG_CACHE',
                    'maxHoursWithoutRefresh' => 12,
                    'defaultFields' => new List<Object>{ 'Id', 'Username' }
                }
            },
            result.get('selectorNameToInfo'),
            'The query info of each cached selector should match the expected one.'
        );
        Assert.areEqual(new Map<String, Object>(), result.get('selectorNameToSkipReason'), 'No cached selector should be skipped.');
    }

    @IsTest
    static void describeCachedSelectorsWithFailingSelector() {
        // Setup
        SOQL.mock(ApexTypeImplementor.SObjectType)
            .thenReturn(implementorsOf(new List<String>{ 'SOQLConnector_Test.SOQL_CachedBusinessHours', 'SOQLConnector_Test.SOQL_CachedProfile' }));

        // Test
        Map<String, Object> result = call('describeCachedSelectors', null);

        // Verify
        Map<String, Object> selectorNameToSkipReason = (Map<String, Object>) result.get('selectorNameToSkipReason');
        Map<String, Object> selectorNameToInfo = (Map<String, Object>) result.get('selectorNameToInfo');

        Assert.areEqual(
            'The selector could not be built: System.IllegalArgumentException: The cached selector broke while building its query',
            selectorNameToSkipReason.get(SOQL_CachedBusinessHours.class.getName()),
            'The skip reason should match the expected one.'
        );
        Assert.areEqual(new Set<String>{ SOQL_CachedProfile.class.getName() }, selectorNameToInfo.keySet(), 'The other cached selectors should be described.');
    }

    @IsTest
    static void describeCachedSelectorsNotMocked() {
        // Test
        Map<String, Object> result = call('describeCachedSelectors', null);

        // Verify
        Assert.areEqual(new Set<String>{ 'selectorNameToInfo', 'selectorNameToSkipReason' }, result.keySet(), 'The ApexTypeImplementor query should run.');
    }

    @IsTest
    static void describeLogger() {
        // Setup
        SOQL.mock(ApexTypeImplementor.SObjectType).thenReturn(implementorsOf(new List<String>{ 'SOQLConnector_Test.QueryLogger' }));

        // Test
        Map<String, Object> result = call('describeLogger', null);

        // Verify
        Assert.areEqual(QueryLogger.class.getName(), result.get('loggerName'), 'The logger name should match the expected one.');
    }

    @IsTest
    static void describeLoggerWithoutLogger() {
        // Setup
        SOQL.mock(ApexTypeImplementor.SObjectType).thenReturn(new List<ApexTypeImplementor>());

        // Test
        Map<String, Object> result = call('describeLogger', null);

        // Verify
        Assert.areEqual(new Map<String, Object>{ 'loggerName' => null }, result, 'The logger name should be empty when no class implements SOQL.Logger.');
    }

    @IsTest
    static void describeLoggerNotMocked() {
        // Test
        Map<String, Object> result = call('describeLogger', null);

        // Verify
        Assert.areEqual(new Set<String>{ 'loggerName' }, result.keySet(), 'The ApexTypeImplementor query should run.');
    }

    private static List<ApexTypeImplementor> implementorsOf(List<String> classNames) {
        String namespace = SOQL.class.getName().removeEnd('SOQL').removeEnd('.');
        List<Map<String, Object>> implementors = new List<Map<String, Object>>();

        for (String className : classNames) {
            implementors.add(new Map<String, Object>{ 'ClassName' => className, 'ClassNamespacePrefix' => String.isBlank(namespace) ? null : namespace });
        }

        // JSON sets the fields, which are not writable.
        return (List<ApexTypeImplementor>) JSON.deserialize(JSON.serialize(implementors), List<ApexTypeImplementor>.class);
    }

    private static Map<String, Object> call(String action, Map<String, Object> args) {
        return (Map<String, Object>) JSON.deserializeUntyped((String) callable().call(action, args));
    }

    private static Callable callable() {
        return (Callable) Type.forName('SOQLConnector').newInstance();
    }

    public class SOQL_Account extends SOQL implements SOQL.Selector {
        public SOQL_Account query() {
            return new SOQL_Account();
        }

        private SOQL_Account() {
            super(Account.SObjectType);
            with(Account.Name);
        }
    }

    public class SOQL_Contact extends SOQL implements SOQL.Selector {
        public SOQL_Contact query() {
            return new SOQL_Contact();
        }

        private SOQL_Contact() {
            super(Contact.SObjectType);
            with(Contact.LastName);
            systemMode();
            withoutSharing();
        }
    }

    public class SOQL_CachedProfile extends SOQLCache implements SOQLCache.Selector {
        public SOQL_CachedProfile query() {
            return new SOQL_CachedProfile();
        }

        private SOQL_CachedProfile() {
            super(Profile.SObjectType);
            with(Profile.Name);
        }
    }

    public class SOQL_CachedUser extends SOQLCache implements SOQLCache.Selector {
        public SOQL_CachedUser query() {
            return new SOQL_CachedUser();
        }

        private SOQL_CachedUser() {
            super(User.SObjectType);
            cacheInOrgCache();
            maxHoursWithoutRefresh(12);
            with(User.Username);
        }
    }

    public class SOQL_CachedBusinessHours extends SOQLCache implements SOQLCache.Selector {
        public SOQL_CachedBusinessHours query() {
            return new SOQL_CachedBusinessHours();
        }

        private SOQL_CachedBusinessHours() {
            super(BusinessHours.SObjectType);
            throw new IllegalArgumentException('The cached selector broke while building its query');
        }
    }

    public class QueryLogger implements SOQL.Logger {
        public void log(SOQL.Error error) {
            System.debug(LoggingLevel.ERROR, error.getQuery());
        }
    }

    public class SOQL_Opportunity extends SOQL implements SOQL.Selector {
        public SOQL_Opportunity query() {
            return new SOQL_Opportunity();
        }

        private SOQL_Opportunity() {
            super(Opportunity.SObjectType);
            throw new IllegalArgumentException('The selector broke while building its query');
        }
    }
}
