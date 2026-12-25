/**
 * Copyright (c) 2026 Beyond The Cloud Sp. z o.o. (BeyondTheCloud.Dev)
 * Licensed under the MIT License (https://github.com/beyond-the-cloud-dev/soql-lib/blob/main/LICENSE)
 *
 * v6.15.0
 *
 * PMD False Positives:
 * - AvoidGlobalModifier: Callers in another namespace reach only global classes
 * - ApexDoc: Variable names are self-documented.
 **/
@SuppressWarnings('PMD.AvoidGlobalModifier,PMD.ApexDoc')
global inherited sharing class SOQLConnector implements Callable, SOQL.Connector {
    private static final Map<String, Action> ACTIONS = new Map<String, Action>{
        'describe' => new Describe(),
        'describeSelectors' => new DescribeSelectors(),
        'describeCachedSelectors' => new DescribeCachedSelectors(),
        'describeLogger' => new DescribeLogger()
    };
    private static final String NAMESPACE = SOQL.class.getName().removeEnd('SOQL').removeEnd('.');

    private interface Action {
        Object run();
    }

    global Object call(String action, Map<String, Object> args) {
        Action handler = ACTIONS.get(action);

        if (handler == null) {
            throw new IllegalArgumentException('SOQLConnector does not know action "' + action + '". Known actions: ' + String.join(ACTIONS.keySet(), ', '));
        }

        return JSON.serialize(handler.run());
    }

    private class Describe implements Action {
        public Object run() {
            return new Map<String, Object>{ 'version' => '6.15.0', 'namespace' => NAMESPACE, 'actions' => ACTIONS.keySet() };
        }
    }

    private abstract class SelectorsAction implements Action {
        public Object run() {
            Map<String, Object> selectorNameToInfo = new Map<String, Object>();
            Map<String, String> selectorNameToSkipReason = new Map<String, String>();

            for (ApexTypeImplementor selector : (List<ApexTypeImplementor>) implementorsOf(this.selectorInterface()).toList()) {
                try {
                    // Selectors hide their constructor. JSON creates the instance without running one, and query() returns a fully built selector.
                    selectorNameToInfo.put(nameOf(selector), this.infoOf(JSON.deserialize('{}', Type.forName(selector.ClassNamespacePrefix, selector.ClassName))));
                } catch (Exception err) {
                    selectorNameToSkipReason.put(nameOf(selector), 'The selector could not be built: ' + err.getTypeName() + ': ' + err.getMessage());
                }
            }

            return new Map<String, Object>{ 'selectorNameToInfo' => selectorNameToInfo, 'selectorNameToSkipReason' => selectorNameToSkipReason };
        }

        protected abstract String selectorInterface();
        protected abstract Map<String, Object> infoOf(Object selector);
    }

    private class DescribeSelectors extends SelectorsAction {
        protected override String selectorInterface() {
            return 'SOQL.Selector';
        }

        protected override Map<String, Object> infoOf(Object selector) {
            SOQL.QueryInfo info = ((SOQL.Selector) selector).query().info();

            return new Map<String, Object>{
                'sObjectType' => info.sObjectType().toString(),
                'accessLevel' => info.accessLevel() == AccessLevel.SYSTEM_MODE ? 'SYSTEM_MODE' : 'USER_MODE',
                'sharingMode' => info.sharingMode(),
                'defaultFields' => info.defaultFields()
            };
        }
    }

    private class DescribeCachedSelectors extends SelectorsAction {
        protected override String selectorInterface() {
            return 'SOQLCache.Selector';
        }

        protected override Map<String, Object> infoOf(Object selector) {
            SOQLCache.QueryInfo info = ((SOQLCache.Selector) selector).query().info();

            return new Map<String, Object>{
                'sObjectType' => info.sObjectType().toString(),
                'cacheStorage' => info.cacheStorage(),
                'maxHoursWithoutRefresh' => info.maxHoursWithoutRefresh(),
                'defaultFields' => info.defaultFields()
            };
        }
    }

    private class DescribeLogger implements Action {
        public Object run() {
            // SOQL Lib calls a single logger, so one row is enough.
            ApexTypeImplementor logger = (ApexTypeImplementor) implementorsOf('SOQL.Logger').setLimit(1).toObject();

            return new Map<String, Object>{ 'loggerName' => logger == null ? null : nameOf(logger) };
        }
    }

    private static SOQL.Queryable implementorsOf(String interfaceName) {
        return SOQL.of(ApexTypeImplementor.SObjectType)
            .with(ApexTypeImplementor.ClassName, ApexTypeImplementor.ClassNamespacePrefix)
            .whereAre(
                SOQL.FilterGroup
                    .add(SOQL.Filter.with(ApexTypeImplementor.InterfaceName).equal(interfaceName))
                    .add(SOQL.Filter.with(ApexTypeImplementor.InterfaceNamespacePrefix).equal(NAMESPACE))
                    .add(SOQL.Filter.with(ApexTypeImplementor.IsConcrete).isTrue())
            )
            .systemMode();
    }

    private static String nameOf(ApexTypeImplementor implementor) {
        return String.isBlank(implementor.ClassNamespacePrefix) ? implementor.ClassName : implementor.ClassNamespacePrefix + '.' + implementor.ClassName;
    }
}
