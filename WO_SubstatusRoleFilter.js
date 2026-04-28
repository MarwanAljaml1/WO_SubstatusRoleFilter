var WO_SubstatusRoleFilter = (function () {
    var allowedSubstatusIds = [];
    var isLoaded = false;
    var isRegistered = false;

    function onLoad(executionContext) {
        var formContext = executionContext.getFormContext();
        loadAllowedSubstatuses()
            .then(function (ids) {
                allowedSubstatusIds = ids;
                isLoaded = true;
                registerLookupFilter(formContext);
            })
            .catch(function (error) {
                console.error("Failed to load substatus role configuration.", error);
                allowedSubstatusIds = [];
                isLoaded = true;
                registerLookupFilter(formContext);
            });
    }

    function registerLookupFilter(formContext) {
        if (isRegistered) return;

        var substatusAttr = formContext.getAttribute("msdyn_substatus");
        if (!substatusAttr) return;

        substatusAttr.controls.forEach(function (control) {
            control.addPreSearch(function () {
                applyFilter(control);
            });
        });

        isRegistered = true;
    }

    function loadAllowedSubstatuses() {
        var roles = Xrm.Utility.getGlobalContext().userSettings.roles;
        var roleIds = [];

        roles.forEach(function (role) {
            if (role && role.id) {
                roleIds.push(cleanGuid(role.id));
            }
        });

        if (!roleIds.length) {
            return Promise.resolve([]);
        }

        var roleFilter = roleIds
            .map(function (id) {
                return "_ctk_securityrole_value eq " + id;
            })
            .join(" or ");

        var query =
            "?$select=_ctk_wosubstatus_value" +
            "&$filter=statecode eq 0 and _ctk_wosubstatus_value ne null and (" + roleFilter + ")";

        return Xrm.WebApi.retrieveMultipleRecords("ctk_roleconfiguration", query).then(function (result) {
            var map = {};

            result.entities.forEach(function (row) {
                var substatusId = row["_ctk_wosubstatus_value"];
                if (substatusId) {
                    map[cleanGuid(substatusId)] = true;
                }
            });

            return Object.keys(map);
        });
    }

    function applyFilter(control) {
        if (!isLoaded) {
            return;
        }

        var filterXml;

        if (!allowedSubstatusIds.length) {
            filterXml =
                "<filter type='and'>" +
                    "<condition attribute='msdyn_workordersubstatusid' operator='eq' value='{00000000-0000-0000-0000-000000000000}' />" +
                "</filter>";
        } else {
            var valuesXml = allowedSubstatusIds
                .map(function (id) {
                    return "<value>{" + id + "}</value>";
                })
                .join("");

            filterXml =
                "<filter type='and'>" +
                    "<condition attribute='msdyn_workordersubstatusid' operator='in'>" +
                        valuesXml +
                    "</condition>" +
                "</filter>";
        }

        control.addCustomFilter(filterXml, "msdyn_workordersubstatus");
    }

    function cleanGuid(id) {
        return id.replace(/[{}]/g, "").toLowerCase();
    }

    return {
        onLoad: onLoad
    };
})();