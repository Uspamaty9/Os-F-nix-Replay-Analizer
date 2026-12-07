(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // ../../../../../../opt/npm-tools/node_modules/react/cjs/react.development.js
  var require_react_development = __commonJS({
    "../../../../../../opt/npm-tools/node_modules/react/cjs/react.development.js"(exports, module) {
      "use strict";
      (function() {
        function defineDeprecationWarning(methodName, info) {
          Object.defineProperty(Component.prototype, methodName, {
            get: function() {
              console.warn(
                "%s(...) is deprecated in plain JavaScript React classes. %s",
                info[0],
                info[1]
              );
            }
          });
        }
        function getIteratorFn(maybeIterable) {
          if (null === maybeIterable || "object" !== typeof maybeIterable)
            return null;
          maybeIterable = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable["@@iterator"];
          return "function" === typeof maybeIterable ? maybeIterable : null;
        }
        function warnNoop(publicInstance, callerName) {
          publicInstance = (publicInstance = publicInstance.constructor) && (publicInstance.displayName || publicInstance.name) || "ReactClass";
          var warningKey = publicInstance + "." + callerName;
          didWarnStateUpdateForUnmountedComponent[warningKey] || (console.error(
            "Can't call %s on a component that is not yet mounted. This is a no-op, but it might indicate a bug in your application. Instead, assign to `this.state` directly or define a `state = {};` class property with the desired state in the %s component.",
            callerName,
            publicInstance
          ), didWarnStateUpdateForUnmountedComponent[warningKey] = true);
        }
        function Component(props, context, updater) {
          this.props = props;
          this.context = context;
          this.refs = emptyObject;
          this.updater = updater || ReactNoopUpdateQueue;
        }
        function ComponentDummy() {
        }
        function PureComponent(props, context, updater) {
          this.props = props;
          this.context = context;
          this.refs = emptyObject;
          this.updater = updater || ReactNoopUpdateQueue;
        }
        function noop() {
        }
        function testStringCoercion(value) {
          return "" + value;
        }
        function checkKeyStringCoercion(value) {
          try {
            testStringCoercion(value);
            var JSCompiler_inline_result = false;
          } catch (e) {
            JSCompiler_inline_result = true;
          }
          if (JSCompiler_inline_result) {
            JSCompiler_inline_result = console;
            var JSCompiler_temp_const = JSCompiler_inline_result.error;
            var JSCompiler_inline_result$jscomp$0 = "function" === typeof Symbol && Symbol.toStringTag && value[Symbol.toStringTag] || value.constructor.name || "Object";
            JSCompiler_temp_const.call(
              JSCompiler_inline_result,
              "The provided key is an unsupported type %s. This value must be coerced to a string before using it here.",
              JSCompiler_inline_result$jscomp$0
            );
            return testStringCoercion(value);
          }
        }
        function getComponentNameFromType(type) {
          if (null == type) return null;
          if ("function" === typeof type)
            return type.$$typeof === REACT_CLIENT_REFERENCE ? null : type.displayName || type.name || null;
          if ("string" === typeof type) return type;
          switch (type) {
            case REACT_FRAGMENT_TYPE:
              return "Fragment";
            case REACT_PROFILER_TYPE:
              return "Profiler";
            case REACT_STRICT_MODE_TYPE:
              return "StrictMode";
            case REACT_SUSPENSE_TYPE:
              return "Suspense";
            case REACT_SUSPENSE_LIST_TYPE:
              return "SuspenseList";
            case REACT_ACTIVITY_TYPE:
              return "Activity";
          }
          if ("object" === typeof type)
            switch ("number" === typeof type.tag && console.error(
              "Received an unexpected object in getComponentNameFromType(). This is likely a bug in React. Please file an issue."
            ), type.$$typeof) {
              case REACT_PORTAL_TYPE:
                return "Portal";
              case REACT_CONTEXT_TYPE:
                return type.displayName || "Context";
              case REACT_CONSUMER_TYPE:
                return (type._context.displayName || "Context") + ".Consumer";
              case REACT_FORWARD_REF_TYPE:
                var innerType = type.render;
                type = type.displayName;
                type || (type = innerType.displayName || innerType.name || "", type = "" !== type ? "ForwardRef(" + type + ")" : "ForwardRef");
                return type;
              case REACT_MEMO_TYPE:
                return innerType = type.displayName || null, null !== innerType ? innerType : getComponentNameFromType(type.type) || "Memo";
              case REACT_LAZY_TYPE:
                innerType = type._payload;
                type = type._init;
                try {
                  return getComponentNameFromType(type(innerType));
                } catch (x) {
                }
            }
          return null;
        }
        function getTaskName(type) {
          if (type === REACT_FRAGMENT_TYPE) return "<>";
          if ("object" === typeof type && null !== type && type.$$typeof === REACT_LAZY_TYPE)
            return "<...>";
          try {
            var name = getComponentNameFromType(type);
            return name ? "<" + name + ">" : "<...>";
          } catch (x) {
            return "<...>";
          }
        }
        function getOwner() {
          var dispatcher = ReactSharedInternals.A;
          return null === dispatcher ? null : dispatcher.getOwner();
        }
        function UnknownOwner() {
          return Error("react-stack-top-frame");
        }
        function hasValidKey(config) {
          if (hasOwnProperty.call(config, "key")) {
            var getter = Object.getOwnPropertyDescriptor(config, "key").get;
            if (getter && getter.isReactWarning) return false;
          }
          return void 0 !== config.key;
        }
        function defineKeyPropWarningGetter(props, displayName) {
          function warnAboutAccessingKey() {
            specialPropKeyWarningShown || (specialPropKeyWarningShown = true, console.error(
              "%s: `key` is not a prop. Trying to access it will result in `undefined` being returned. If you need to access the same value within the child component, you should pass it as a different prop. (https://react.dev/link/special-props)",
              displayName
            ));
          }
          warnAboutAccessingKey.isReactWarning = true;
          Object.defineProperty(props, "key", {
            get: warnAboutAccessingKey,
            configurable: true
          });
        }
        function elementRefGetterWithDeprecationWarning() {
          var componentName = getComponentNameFromType(this.type);
          didWarnAboutElementRef[componentName] || (didWarnAboutElementRef[componentName] = true, console.error(
            "Accessing element.ref was removed in React 19. ref is now a regular prop. It will be removed from the JSX Element type in a future release."
          ));
          componentName = this.props.ref;
          return void 0 !== componentName ? componentName : null;
        }
        function ReactElement(type, key, props, owner, debugStack, debugTask) {
          var refProp = props.ref;
          type = {
            $$typeof: REACT_ELEMENT_TYPE,
            type,
            key,
            props,
            _owner: owner
          };
          null !== (void 0 !== refProp ? refProp : null) ? Object.defineProperty(type, "ref", {
            enumerable: false,
            get: elementRefGetterWithDeprecationWarning
          }) : Object.defineProperty(type, "ref", { enumerable: false, value: null });
          type._store = {};
          Object.defineProperty(type._store, "validated", {
            configurable: false,
            enumerable: false,
            writable: true,
            value: 0
          });
          Object.defineProperty(type, "_debugInfo", {
            configurable: false,
            enumerable: false,
            writable: true,
            value: null
          });
          Object.defineProperty(type, "_debugStack", {
            configurable: false,
            enumerable: false,
            writable: true,
            value: debugStack
          });
          Object.defineProperty(type, "_debugTask", {
            configurable: false,
            enumerable: false,
            writable: true,
            value: debugTask
          });
          Object.freeze && (Object.freeze(type.props), Object.freeze(type));
          return type;
        }
        function cloneAndReplaceKey(oldElement, newKey) {
          newKey = ReactElement(
            oldElement.type,
            newKey,
            oldElement.props,
            oldElement._owner,
            oldElement._debugStack,
            oldElement._debugTask
          );
          oldElement._store && (newKey._store.validated = oldElement._store.validated);
          return newKey;
        }
        function validateChildKeys(node) {
          isValidElement(node) ? node._store && (node._store.validated = 1) : "object" === typeof node && null !== node && node.$$typeof === REACT_LAZY_TYPE && ("fulfilled" === node._payload.status ? isValidElement(node._payload.value) && node._payload.value._store && (node._payload.value._store.validated = 1) : node._store && (node._store.validated = 1));
        }
        function isValidElement(object) {
          return "object" === typeof object && null !== object && object.$$typeof === REACT_ELEMENT_TYPE;
        }
        function escape(key) {
          var escaperLookup = { "=": "=0", ":": "=2" };
          return "$" + key.replace(/[=:]/g, function(match) {
            return escaperLookup[match];
          });
        }
        function getElementKey(element, index) {
          return "object" === typeof element && null !== element && null != element.key ? (checkKeyStringCoercion(element.key), escape("" + element.key)) : index.toString(36);
        }
        function resolveThenable(thenable) {
          switch (thenable.status) {
            case "fulfilled":
              return thenable.value;
            case "rejected":
              throw thenable.reason;
            default:
              switch ("string" === typeof thenable.status ? thenable.then(noop, noop) : (thenable.status = "pending", thenable.then(
                function(fulfilledValue) {
                  "pending" === thenable.status && (thenable.status = "fulfilled", thenable.value = fulfilledValue);
                },
                function(error) {
                  "pending" === thenable.status && (thenable.status = "rejected", thenable.reason = error);
                }
              )), thenable.status) {
                case "fulfilled":
                  return thenable.value;
                case "rejected":
                  throw thenable.reason;
              }
          }
          throw thenable;
        }
        function mapIntoArray(children, array, escapedPrefix, nameSoFar, callback) {
          var type = typeof children;
          if ("undefined" === type || "boolean" === type) children = null;
          var invokeCallback = false;
          if (null === children) invokeCallback = true;
          else
            switch (type) {
              case "bigint":
              case "string":
              case "number":
                invokeCallback = true;
                break;
              case "object":
                switch (children.$$typeof) {
                  case REACT_ELEMENT_TYPE:
                  case REACT_PORTAL_TYPE:
                    invokeCallback = true;
                    break;
                  case REACT_LAZY_TYPE:
                    return invokeCallback = children._init, mapIntoArray(
                      invokeCallback(children._payload),
                      array,
                      escapedPrefix,
                      nameSoFar,
                      callback
                    );
                }
            }
          if (invokeCallback) {
            invokeCallback = children;
            callback = callback(invokeCallback);
            var childKey = "" === nameSoFar ? "." + getElementKey(invokeCallback, 0) : nameSoFar;
            isArrayImpl(callback) ? (escapedPrefix = "", null != childKey && (escapedPrefix = childKey.replace(userProvidedKeyEscapeRegex, "$&/") + "/"), mapIntoArray(callback, array, escapedPrefix, "", function(c) {
              return c;
            })) : null != callback && (isValidElement(callback) && (null != callback.key && (invokeCallback && invokeCallback.key === callback.key || checkKeyStringCoercion(callback.key)), escapedPrefix = cloneAndReplaceKey(
              callback,
              escapedPrefix + (null == callback.key || invokeCallback && invokeCallback.key === callback.key ? "" : ("" + callback.key).replace(
                userProvidedKeyEscapeRegex,
                "$&/"
              ) + "/") + childKey
            ), "" !== nameSoFar && null != invokeCallback && isValidElement(invokeCallback) && null == invokeCallback.key && invokeCallback._store && !invokeCallback._store.validated && (escapedPrefix._store.validated = 2), callback = escapedPrefix), array.push(callback));
            return 1;
          }
          invokeCallback = 0;
          childKey = "" === nameSoFar ? "." : nameSoFar + ":";
          if (isArrayImpl(children))
            for (var i = 0; i < children.length; i++)
              nameSoFar = children[i], type = childKey + getElementKey(nameSoFar, i), invokeCallback += mapIntoArray(
                nameSoFar,
                array,
                escapedPrefix,
                type,
                callback
              );
          else if (i = getIteratorFn(children), "function" === typeof i)
            for (i === children.entries && (didWarnAboutMaps || console.warn(
              "Using Maps as children is not supported. Use an array of keyed ReactElements instead."
            ), didWarnAboutMaps = true), children = i.call(children), i = 0; !(nameSoFar = children.next()).done; )
              nameSoFar = nameSoFar.value, type = childKey + getElementKey(nameSoFar, i++), invokeCallback += mapIntoArray(
                nameSoFar,
                array,
                escapedPrefix,
                type,
                callback
              );
          else if ("object" === type) {
            if ("function" === typeof children.then)
              return mapIntoArray(
                resolveThenable(children),
                array,
                escapedPrefix,
                nameSoFar,
                callback
              );
            array = String(children);
            throw Error(
              "Objects are not valid as a React child (found: " + ("[object Object]" === array ? "object with keys {" + Object.keys(children).join(", ") + "}" : array) + "). If you meant to render a collection of children, use an array instead."
            );
          }
          return invokeCallback;
        }
        function mapChildren(children, func, context) {
          if (null == children) return children;
          var result = [], count = 0;
          mapIntoArray(children, result, "", "", function(child) {
            return func.call(context, child, count++);
          });
          return result;
        }
        function lazyInitializer(payload) {
          if (-1 === payload._status) {
            var ioInfo = payload._ioInfo;
            null != ioInfo && (ioInfo.start = ioInfo.end = performance.now());
            ioInfo = payload._result;
            var thenable = ioInfo();
            thenable.then(
              function(moduleObject) {
                if (0 === payload._status || -1 === payload._status) {
                  payload._status = 1;
                  payload._result = moduleObject;
                  var _ioInfo = payload._ioInfo;
                  null != _ioInfo && (_ioInfo.end = performance.now());
                  void 0 === thenable.status && (thenable.status = "fulfilled", thenable.value = moduleObject);
                }
              },
              function(error) {
                if (0 === payload._status || -1 === payload._status) {
                  payload._status = 2;
                  payload._result = error;
                  var _ioInfo2 = payload._ioInfo;
                  null != _ioInfo2 && (_ioInfo2.end = performance.now());
                  void 0 === thenable.status && (thenable.status = "rejected", thenable.reason = error);
                }
              }
            );
            ioInfo = payload._ioInfo;
            if (null != ioInfo) {
              ioInfo.value = thenable;
              var displayName = thenable.displayName;
              "string" === typeof displayName && (ioInfo.name = displayName);
            }
            -1 === payload._status && (payload._status = 0, payload._result = thenable);
          }
          if (1 === payload._status)
            return ioInfo = payload._result, void 0 === ioInfo && console.error(
              "lazy: Expected the result of a dynamic import() call. Instead received: %s\n\nYour code should look like: \n  const MyComponent = lazy(() => import('./MyComponent'))\n\nDid you accidentally put curly braces around the import?",
              ioInfo
            ), "default" in ioInfo || console.error(
              "lazy: Expected the result of a dynamic import() call. Instead received: %s\n\nYour code should look like: \n  const MyComponent = lazy(() => import('./MyComponent'))",
              ioInfo
            ), ioInfo.default;
          throw payload._result;
        }
        function resolveDispatcher() {
          var dispatcher = ReactSharedInternals.H;
          null === dispatcher && console.error(
            "Invalid hook call. Hooks can only be called inside of the body of a function component. This could happen for one of the following reasons:\n1. You might have mismatching versions of React and the renderer (such as React DOM)\n2. You might be breaking the Rules of Hooks\n3. You might have more than one copy of React in the same app\nSee https://react.dev/link/invalid-hook-call for tips about how to debug and fix this problem."
          );
          return dispatcher;
        }
        function releaseAsyncTransition() {
          ReactSharedInternals.asyncTransitions--;
        }
        function enqueueTask(task) {
          if (null === enqueueTaskImpl)
            try {
              var requireString = ("require" + Math.random()).slice(0, 7);
              enqueueTaskImpl = (module && module[requireString]).call(
                module,
                "timers"
              ).setImmediate;
            } catch (_err) {
              enqueueTaskImpl = function(callback) {
                false === didWarnAboutMessageChannel && (didWarnAboutMessageChannel = true, "undefined" === typeof MessageChannel && console.error(
                  "This browser does not have a MessageChannel implementation, so enqueuing tasks via await act(async () => ...) will fail. Please file an issue at https://github.com/facebook/react/issues if you encounter this warning."
                ));
                var channel = new MessageChannel();
                channel.port1.onmessage = callback;
                channel.port2.postMessage(void 0);
              };
            }
          return enqueueTaskImpl(task);
        }
        function aggregateErrors(errors) {
          return 1 < errors.length && "function" === typeof AggregateError ? new AggregateError(errors) : errors[0];
        }
        function popActScope(prevActQueue, prevActScopeDepth) {
          prevActScopeDepth !== actScopeDepth - 1 && console.error(
            "You seem to have overlapping act() calls, this is not supported. Be sure to await previous act() calls before making a new one. "
          );
          actScopeDepth = prevActScopeDepth;
        }
        function recursivelyFlushAsyncActWork(returnValue, resolve, reject) {
          var queue = ReactSharedInternals.actQueue;
          if (null !== queue)
            if (0 !== queue.length)
              try {
                flushActQueue(queue);
                enqueueTask(function() {
                  return recursivelyFlushAsyncActWork(returnValue, resolve, reject);
                });
                return;
              } catch (error) {
                ReactSharedInternals.thrownErrors.push(error);
              }
            else ReactSharedInternals.actQueue = null;
          0 < ReactSharedInternals.thrownErrors.length ? (queue = aggregateErrors(ReactSharedInternals.thrownErrors), ReactSharedInternals.thrownErrors.length = 0, reject(queue)) : resolve(returnValue);
        }
        function flushActQueue(queue) {
          if (!isFlushing) {
            isFlushing = true;
            var i = 0;
            try {
              for (; i < queue.length; i++) {
                var callback = queue[i];
                do {
                  ReactSharedInternals.didUsePromise = false;
                  var continuation = callback(false);
                  if (null !== continuation) {
                    if (ReactSharedInternals.didUsePromise) {
                      queue[i] = callback;
                      queue.splice(0, i);
                      return;
                    }
                    callback = continuation;
                  } else break;
                } while (1);
              }
              queue.length = 0;
            } catch (error) {
              queue.splice(0, i + 1), ReactSharedInternals.thrownErrors.push(error);
            } finally {
              isFlushing = false;
            }
          }
        }
        "undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ && "function" === typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart && __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart(Error());
        var REACT_ELEMENT_TYPE = /* @__PURE__ */ Symbol.for("react.transitional.element"), REACT_PORTAL_TYPE = /* @__PURE__ */ Symbol.for("react.portal"), REACT_FRAGMENT_TYPE = /* @__PURE__ */ Symbol.for("react.fragment"), REACT_STRICT_MODE_TYPE = /* @__PURE__ */ Symbol.for("react.strict_mode"), REACT_PROFILER_TYPE = /* @__PURE__ */ Symbol.for("react.profiler"), REACT_CONSUMER_TYPE = /* @__PURE__ */ Symbol.for("react.consumer"), REACT_CONTEXT_TYPE = /* @__PURE__ */ Symbol.for("react.context"), REACT_FORWARD_REF_TYPE = /* @__PURE__ */ Symbol.for("react.forward_ref"), REACT_SUSPENSE_TYPE = /* @__PURE__ */ Symbol.for("react.suspense"), REACT_SUSPENSE_LIST_TYPE = /* @__PURE__ */ Symbol.for("react.suspense_list"), REACT_MEMO_TYPE = /* @__PURE__ */ Symbol.for("react.memo"), REACT_LAZY_TYPE = /* @__PURE__ */ Symbol.for("react.lazy"), REACT_ACTIVITY_TYPE = /* @__PURE__ */ Symbol.for("react.activity"), MAYBE_ITERATOR_SYMBOL = Symbol.iterator, didWarnStateUpdateForUnmountedComponent = {}, ReactNoopUpdateQueue = {
          isMounted: function() {
            return false;
          },
          enqueueForceUpdate: function(publicInstance) {
            warnNoop(publicInstance, "forceUpdate");
          },
          enqueueReplaceState: function(publicInstance) {
            warnNoop(publicInstance, "replaceState");
          },
          enqueueSetState: function(publicInstance) {
            warnNoop(publicInstance, "setState");
          }
        }, assign = Object.assign, emptyObject = {};
        Object.freeze(emptyObject);
        Component.prototype.isReactComponent = {};
        Component.prototype.setState = function(partialState, callback) {
          if ("object" !== typeof partialState && "function" !== typeof partialState && null != partialState)
            throw Error(
              "takes an object of state variables to update or a function which returns an object of state variables."
            );
          this.updater.enqueueSetState(this, partialState, callback, "setState");
        };
        Component.prototype.forceUpdate = function(callback) {
          this.updater.enqueueForceUpdate(this, callback, "forceUpdate");
        };
        var deprecatedAPIs = {
          isMounted: [
            "isMounted",
            "Instead, make sure to clean up subscriptions and pending requests in componentWillUnmount to prevent memory leaks."
          ],
          replaceState: [
            "replaceState",
            "Refactor your code to use setState instead (see https://github.com/facebook/react/issues/3236)."
          ]
        };
        for (fnName in deprecatedAPIs)
          deprecatedAPIs.hasOwnProperty(fnName) && defineDeprecationWarning(fnName, deprecatedAPIs[fnName]);
        ComponentDummy.prototype = Component.prototype;
        deprecatedAPIs = PureComponent.prototype = new ComponentDummy();
        deprecatedAPIs.constructor = PureComponent;
        assign(deprecatedAPIs, Component.prototype);
        deprecatedAPIs.isPureReactComponent = true;
        var isArrayImpl = Array.isArray, REACT_CLIENT_REFERENCE = /* @__PURE__ */ Symbol.for("react.client.reference"), ReactSharedInternals = {
          H: null,
          A: null,
          T: null,
          S: null,
          actQueue: null,
          asyncTransitions: 0,
          isBatchingLegacy: false,
          didScheduleLegacyUpdate: false,
          didUsePromise: false,
          thrownErrors: [],
          getCurrentStack: null,
          recentlyCreatedOwnerStacks: 0
        }, hasOwnProperty = Object.prototype.hasOwnProperty, createTask = console.createTask ? console.createTask : function() {
          return null;
        };
        deprecatedAPIs = {
          react_stack_bottom_frame: function(callStackForError) {
            return callStackForError();
          }
        };
        var specialPropKeyWarningShown, didWarnAboutOldJSXRuntime;
        var didWarnAboutElementRef = {};
        var unknownOwnerDebugStack = deprecatedAPIs.react_stack_bottom_frame.bind(
          deprecatedAPIs,
          UnknownOwner
        )();
        var unknownOwnerDebugTask = createTask(getTaskName(UnknownOwner));
        var didWarnAboutMaps = false, userProvidedKeyEscapeRegex = /\/+/g, reportGlobalError = "function" === typeof reportError ? reportError : function(error) {
          if ("object" === typeof window && "function" === typeof window.ErrorEvent) {
            var event = new window.ErrorEvent("error", {
              bubbles: true,
              cancelable: true,
              message: "object" === typeof error && null !== error && "string" === typeof error.message ? String(error.message) : String(error),
              error
            });
            if (!window.dispatchEvent(event)) return;
          } else if ("object" === typeof process && "function" === typeof process.emit) {
            process.emit("uncaughtException", error);
            return;
          }
          console.error(error);
        }, didWarnAboutMessageChannel = false, enqueueTaskImpl = null, actScopeDepth = 0, didWarnNoAwaitAct = false, isFlushing = false, queueSeveralMicrotasks = "function" === typeof queueMicrotask ? function(callback) {
          queueMicrotask(function() {
            return queueMicrotask(callback);
          });
        } : enqueueTask;
        deprecatedAPIs = Object.freeze({
          __proto__: null,
          c: function(size) {
            return resolveDispatcher().useMemoCache(size);
          }
        });
        var fnName = {
          map: mapChildren,
          forEach: function(children, forEachFunc, forEachContext) {
            mapChildren(
              children,
              function() {
                forEachFunc.apply(this, arguments);
              },
              forEachContext
            );
          },
          count: function(children) {
            var n = 0;
            mapChildren(children, function() {
              n++;
            });
            return n;
          },
          toArray: function(children) {
            return mapChildren(children, function(child) {
              return child;
            }) || [];
          },
          only: function(children) {
            if (!isValidElement(children))
              throw Error(
                "React.Children.only expected to receive a single React element child."
              );
            return children;
          }
        };
        exports.Activity = REACT_ACTIVITY_TYPE;
        exports.Children = fnName;
        exports.Component = Component;
        exports.Fragment = REACT_FRAGMENT_TYPE;
        exports.Profiler = REACT_PROFILER_TYPE;
        exports.PureComponent = PureComponent;
        exports.StrictMode = REACT_STRICT_MODE_TYPE;
        exports.Suspense = REACT_SUSPENSE_TYPE;
        exports.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = ReactSharedInternals;
        exports.__COMPILER_RUNTIME = deprecatedAPIs;
        exports.act = function(callback) {
          var prevActQueue = ReactSharedInternals.actQueue, prevActScopeDepth = actScopeDepth;
          actScopeDepth++;
          var queue = ReactSharedInternals.actQueue = null !== prevActQueue ? prevActQueue : [], didAwaitActCall = false;
          try {
            var result = callback();
          } catch (error) {
            ReactSharedInternals.thrownErrors.push(error);
          }
          if (0 < ReactSharedInternals.thrownErrors.length)
            throw popActScope(prevActQueue, prevActScopeDepth), callback = aggregateErrors(ReactSharedInternals.thrownErrors), ReactSharedInternals.thrownErrors.length = 0, callback;
          if (null !== result && "object" === typeof result && "function" === typeof result.then) {
            var thenable = result;
            queueSeveralMicrotasks(function() {
              didAwaitActCall || didWarnNoAwaitAct || (didWarnNoAwaitAct = true, console.error(
                "You called act(async () => ...) without await. This could lead to unexpected testing behaviour, interleaving multiple act calls and mixing their scopes. You should - await act(async () => ...);"
              ));
            });
            return {
              then: function(resolve, reject) {
                didAwaitActCall = true;
                thenable.then(
                  function(returnValue) {
                    popActScope(prevActQueue, prevActScopeDepth);
                    if (0 === prevActScopeDepth) {
                      try {
                        flushActQueue(queue), enqueueTask(function() {
                          return recursivelyFlushAsyncActWork(
                            returnValue,
                            resolve,
                            reject
                          );
                        });
                      } catch (error$0) {
                        ReactSharedInternals.thrownErrors.push(error$0);
                      }
                      if (0 < ReactSharedInternals.thrownErrors.length) {
                        var _thrownError = aggregateErrors(
                          ReactSharedInternals.thrownErrors
                        );
                        ReactSharedInternals.thrownErrors.length = 0;
                        reject(_thrownError);
                      }
                    } else resolve(returnValue);
                  },
                  function(error) {
                    popActScope(prevActQueue, prevActScopeDepth);
                    0 < ReactSharedInternals.thrownErrors.length ? (error = aggregateErrors(
                      ReactSharedInternals.thrownErrors
                    ), ReactSharedInternals.thrownErrors.length = 0, reject(error)) : reject(error);
                  }
                );
              }
            };
          }
          var returnValue$jscomp$0 = result;
          popActScope(prevActQueue, prevActScopeDepth);
          0 === prevActScopeDepth && (flushActQueue(queue), 0 !== queue.length && queueSeveralMicrotasks(function() {
            didAwaitActCall || didWarnNoAwaitAct || (didWarnNoAwaitAct = true, console.error(
              "A component suspended inside an `act` scope, but the `act` call was not awaited. When testing React components that depend on asynchronous data, you must await the result:\n\nawait act(() => ...)"
            ));
          }), ReactSharedInternals.actQueue = null);
          if (0 < ReactSharedInternals.thrownErrors.length)
            throw callback = aggregateErrors(ReactSharedInternals.thrownErrors), ReactSharedInternals.thrownErrors.length = 0, callback;
          return {
            then: function(resolve, reject) {
              didAwaitActCall = true;
              0 === prevActScopeDepth ? (ReactSharedInternals.actQueue = queue, enqueueTask(function() {
                return recursivelyFlushAsyncActWork(
                  returnValue$jscomp$0,
                  resolve,
                  reject
                );
              })) : resolve(returnValue$jscomp$0);
            }
          };
        };
        exports.cache = function(fn) {
          return function() {
            return fn.apply(null, arguments);
          };
        };
        exports.cacheSignal = function() {
          return null;
        };
        exports.captureOwnerStack = function() {
          var getCurrentStack = ReactSharedInternals.getCurrentStack;
          return null === getCurrentStack ? null : getCurrentStack();
        };
        exports.cloneElement = function(element, config, children) {
          if (null === element || void 0 === element)
            throw Error(
              "The argument must be a React element, but you passed " + element + "."
            );
          var props = assign({}, element.props), key = element.key, owner = element._owner;
          if (null != config) {
            var JSCompiler_inline_result;
            a: {
              if (hasOwnProperty.call(config, "ref") && (JSCompiler_inline_result = Object.getOwnPropertyDescriptor(
                config,
                "ref"
              ).get) && JSCompiler_inline_result.isReactWarning) {
                JSCompiler_inline_result = false;
                break a;
              }
              JSCompiler_inline_result = void 0 !== config.ref;
            }
            JSCompiler_inline_result && (owner = getOwner());
            hasValidKey(config) && (checkKeyStringCoercion(config.key), key = "" + config.key);
            for (propName in config)
              !hasOwnProperty.call(config, propName) || "key" === propName || "__self" === propName || "__source" === propName || "ref" === propName && void 0 === config.ref || (props[propName] = config[propName]);
          }
          var propName = arguments.length - 2;
          if (1 === propName) props.children = children;
          else if (1 < propName) {
            JSCompiler_inline_result = Array(propName);
            for (var i = 0; i < propName; i++)
              JSCompiler_inline_result[i] = arguments[i + 2];
            props.children = JSCompiler_inline_result;
          }
          props = ReactElement(
            element.type,
            key,
            props,
            owner,
            element._debugStack,
            element._debugTask
          );
          for (key = 2; key < arguments.length; key++)
            validateChildKeys(arguments[key]);
          return props;
        };
        exports.createContext = function(defaultValue) {
          defaultValue = {
            $$typeof: REACT_CONTEXT_TYPE,
            _currentValue: defaultValue,
            _currentValue2: defaultValue,
            _threadCount: 0,
            Provider: null,
            Consumer: null
          };
          defaultValue.Provider = defaultValue;
          defaultValue.Consumer = {
            $$typeof: REACT_CONSUMER_TYPE,
            _context: defaultValue
          };
          defaultValue._currentRenderer = null;
          defaultValue._currentRenderer2 = null;
          return defaultValue;
        };
        exports.createElement = function(type, config, children) {
          for (var i = 2; i < arguments.length; i++)
            validateChildKeys(arguments[i]);
          i = {};
          var key = null;
          if (null != config)
            for (propName in didWarnAboutOldJSXRuntime || !("__self" in config) || "key" in config || (didWarnAboutOldJSXRuntime = true, console.warn(
              "Your app (or one of its dependencies) is using an outdated JSX transform. Update to the modern JSX transform for faster performance: https://react.dev/link/new-jsx-transform"
            )), hasValidKey(config) && (checkKeyStringCoercion(config.key), key = "" + config.key), config)
              hasOwnProperty.call(config, propName) && "key" !== propName && "__self" !== propName && "__source" !== propName && (i[propName] = config[propName]);
          var childrenLength = arguments.length - 2;
          if (1 === childrenLength) i.children = children;
          else if (1 < childrenLength) {
            for (var childArray = Array(childrenLength), _i = 0; _i < childrenLength; _i++)
              childArray[_i] = arguments[_i + 2];
            Object.freeze && Object.freeze(childArray);
            i.children = childArray;
          }
          if (type && type.defaultProps)
            for (propName in childrenLength = type.defaultProps, childrenLength)
              void 0 === i[propName] && (i[propName] = childrenLength[propName]);
          key && defineKeyPropWarningGetter(
            i,
            "function" === typeof type ? type.displayName || type.name || "Unknown" : type
          );
          var propName = 1e4 > ReactSharedInternals.recentlyCreatedOwnerStacks++;
          return ReactElement(
            type,
            key,
            i,
            getOwner(),
            propName ? Error("react-stack-top-frame") : unknownOwnerDebugStack,
            propName ? createTask(getTaskName(type)) : unknownOwnerDebugTask
          );
        };
        exports.createRef = function() {
          var refObject = { current: null };
          Object.seal(refObject);
          return refObject;
        };
        exports.forwardRef = function(render) {
          null != render && render.$$typeof === REACT_MEMO_TYPE ? console.error(
            "forwardRef requires a render function but received a `memo` component. Instead of forwardRef(memo(...)), use memo(forwardRef(...))."
          ) : "function" !== typeof render ? console.error(
            "forwardRef requires a render function but was given %s.",
            null === render ? "null" : typeof render
          ) : 0 !== render.length && 2 !== render.length && console.error(
            "forwardRef render functions accept exactly two parameters: props and ref. %s",
            1 === render.length ? "Did you forget to use the ref parameter?" : "Any additional parameter will be undefined."
          );
          null != render && null != render.defaultProps && console.error(
            "forwardRef render functions do not support defaultProps. Did you accidentally pass a React component?"
          );
          var elementType = { $$typeof: REACT_FORWARD_REF_TYPE, render }, ownName;
          Object.defineProperty(elementType, "displayName", {
            enumerable: false,
            configurable: true,
            get: function() {
              return ownName;
            },
            set: function(name) {
              ownName = name;
              render.name || render.displayName || (Object.defineProperty(render, "name", { value: name }), render.displayName = name);
            }
          });
          return elementType;
        };
        exports.isValidElement = isValidElement;
        exports.lazy = function(ctor) {
          ctor = { _status: -1, _result: ctor };
          var lazyType = {
            $$typeof: REACT_LAZY_TYPE,
            _payload: ctor,
            _init: lazyInitializer
          }, ioInfo = {
            name: "lazy",
            start: -1,
            end: -1,
            value: null,
            owner: null,
            debugStack: Error("react-stack-top-frame"),
            debugTask: console.createTask ? console.createTask("lazy()") : null
          };
          ctor._ioInfo = ioInfo;
          lazyType._debugInfo = [{ awaited: ioInfo }];
          return lazyType;
        };
        exports.memo = function(type, compare) {
          null == type && console.error(
            "memo: The first argument must be a component. Instead received: %s",
            null === type ? "null" : typeof type
          );
          compare = {
            $$typeof: REACT_MEMO_TYPE,
            type,
            compare: void 0 === compare ? null : compare
          };
          var ownName;
          Object.defineProperty(compare, "displayName", {
            enumerable: false,
            configurable: true,
            get: function() {
              return ownName;
            },
            set: function(name) {
              ownName = name;
              type.name || type.displayName || (Object.defineProperty(type, "name", { value: name }), type.displayName = name);
            }
          });
          return compare;
        };
        exports.startTransition = function(scope) {
          var prevTransition = ReactSharedInternals.T, currentTransition = {};
          currentTransition._updatedFibers = /* @__PURE__ */ new Set();
          ReactSharedInternals.T = currentTransition;
          try {
            var returnValue = scope(), onStartTransitionFinish = ReactSharedInternals.S;
            null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
            "object" === typeof returnValue && null !== returnValue && "function" === typeof returnValue.then && (ReactSharedInternals.asyncTransitions++, returnValue.then(releaseAsyncTransition, releaseAsyncTransition), returnValue.then(noop, reportGlobalError));
          } catch (error) {
            reportGlobalError(error);
          } finally {
            null === prevTransition && currentTransition._updatedFibers && (scope = currentTransition._updatedFibers.size, currentTransition._updatedFibers.clear(), 10 < scope && console.warn(
              "Detected a large number of updates inside startTransition. If this is due to a subscription please re-write it to use React provided hooks. Otherwise concurrent mode guarantees are off the table."
            )), null !== prevTransition && null !== currentTransition.types && (null !== prevTransition.types && prevTransition.types !== currentTransition.types && console.error(
              "We expected inner Transitions to have transferred the outer types set and that you cannot add to the outer Transition while inside the inner.This is a bug in React."
            ), prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
          }
        };
        exports.unstable_useCacheRefresh = function() {
          return resolveDispatcher().useCacheRefresh();
        };
        exports.use = function(usable) {
          return resolveDispatcher().use(usable);
        };
        exports.useActionState = function(action, initialState, permalink) {
          return resolveDispatcher().useActionState(
            action,
            initialState,
            permalink
          );
        };
        exports.useCallback = function(callback, deps) {
          return resolveDispatcher().useCallback(callback, deps);
        };
        exports.useContext = function(Context) {
          var dispatcher = resolveDispatcher();
          Context.$$typeof === REACT_CONSUMER_TYPE && console.error(
            "Calling useContext(Context.Consumer) is not supported and will cause bugs. Did you mean to call useContext(Context) instead?"
          );
          return dispatcher.useContext(Context);
        };
        exports.useDebugValue = function(value, formatterFn) {
          return resolveDispatcher().useDebugValue(value, formatterFn);
        };
        exports.useDeferredValue = function(value, initialValue) {
          return resolveDispatcher().useDeferredValue(value, initialValue);
        };
        exports.useEffect = function(create, deps) {
          null == create && console.warn(
            "React Hook useEffect requires an effect callback. Did you forget to pass a callback to the hook?"
          );
          return resolveDispatcher().useEffect(create, deps);
        };
        exports.useEffectEvent = function(callback) {
          return resolveDispatcher().useEffectEvent(callback);
        };
        exports.useId = function() {
          return resolveDispatcher().useId();
        };
        exports.useImperativeHandle = function(ref, create, deps) {
          return resolveDispatcher().useImperativeHandle(ref, create, deps);
        };
        exports.useInsertionEffect = function(create, deps) {
          null == create && console.warn(
            "React Hook useInsertionEffect requires an effect callback. Did you forget to pass a callback to the hook?"
          );
          return resolveDispatcher().useInsertionEffect(create, deps);
        };
        exports.useLayoutEffect = function(create, deps) {
          null == create && console.warn(
            "React Hook useLayoutEffect requires an effect callback. Did you forget to pass a callback to the hook?"
          );
          return resolveDispatcher().useLayoutEffect(create, deps);
        };
        exports.useMemo = function(create, deps) {
          return resolveDispatcher().useMemo(create, deps);
        };
        exports.useOptimistic = function(passthrough, reducer) {
          return resolveDispatcher().useOptimistic(passthrough, reducer);
        };
        exports.useReducer = function(reducer, initialArg, init) {
          return resolveDispatcher().useReducer(reducer, initialArg, init);
        };
        exports.useRef = function(initialValue) {
          return resolveDispatcher().useRef(initialValue);
        };
        exports.useState = function(initialState) {
          return resolveDispatcher().useState(initialState);
        };
        exports.useSyncExternalStore = function(subscribe, getSnapshot, getServerSnapshot) {
          return resolveDispatcher().useSyncExternalStore(
            subscribe,
            getSnapshot,
            getServerSnapshot
          );
        };
        exports.useTransition = function() {
          return resolveDispatcher().useTransition();
        };
        exports.version = "19.2.8";
        "undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ && "function" === typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop && __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop(Error());
      })();
    }
  });

  // ../../../../../../opt/npm-tools/node_modules/react/index.js
  var require_react = __commonJS({
    "../../../../../../opt/npm-tools/node_modules/react/index.js"(exports, module) {
      "use strict";
      if (false) {
        module.exports = null;
      } else {
        module.exports = require_react_development();
      }
    }
  });

  // ../../../../../../opt/npm-tools/node_modules/react-dom/cjs/react-dom.development.js
  var require_react_dom_development = __commonJS({
    "../../../../../../opt/npm-tools/node_modules/react-dom/cjs/react-dom.development.js"(exports) {
      "use strict";
      (function() {
        function noop() {
        }
        function testStringCoercion(value) {
          return "" + value;
        }
        function createPortal$1(children, containerInfo, implementation) {
          var key = 3 < arguments.length && void 0 !== arguments[3] ? arguments[3] : null;
          try {
            testStringCoercion(key);
            var JSCompiler_inline_result = false;
          } catch (e) {
            JSCompiler_inline_result = true;
          }
          JSCompiler_inline_result && (console.error(
            "The provided key is an unsupported type %s. This value must be coerced to a string before using it here.",
            "function" === typeof Symbol && Symbol.toStringTag && key[Symbol.toStringTag] || key.constructor.name || "Object"
          ), testStringCoercion(key));
          return {
            $$typeof: REACT_PORTAL_TYPE,
            key: null == key ? null : "" + key,
            children,
            containerInfo,
            implementation
          };
        }
        function getCrossOriginStringAs(as, input) {
          if ("font" === as) return "";
          if ("string" === typeof input)
            return "use-credentials" === input ? input : "";
        }
        function getValueDescriptorExpectingObjectForWarning(thing) {
          return null === thing ? "`null`" : void 0 === thing ? "`undefined`" : "" === thing ? "an empty string" : 'something with type "' + typeof thing + '"';
        }
        function getValueDescriptorExpectingEnumForWarning(thing) {
          return null === thing ? "`null`" : void 0 === thing ? "`undefined`" : "" === thing ? "an empty string" : "string" === typeof thing ? JSON.stringify(thing) : "number" === typeof thing ? "`" + thing + "`" : 'something with type "' + typeof thing + '"';
        }
        function resolveDispatcher() {
          var dispatcher = ReactSharedInternals.H;
          null === dispatcher && console.error(
            "Invalid hook call. Hooks can only be called inside of the body of a function component. This could happen for one of the following reasons:\n1. You might have mismatching versions of React and the renderer (such as React DOM)\n2. You might be breaking the Rules of Hooks\n3. You might have more than one copy of React in the same app\nSee https://react.dev/link/invalid-hook-call for tips about how to debug and fix this problem."
          );
          return dispatcher;
        }
        "undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ && "function" === typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart && __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart(Error());
        var React2 = require_react(), Internals = {
          d: {
            f: noop,
            r: function() {
              throw Error(
                "Invalid form element. requestFormReset must be passed a form that was rendered by React."
              );
            },
            D: noop,
            C: noop,
            L: noop,
            m: noop,
            X: noop,
            S: noop,
            M: noop
          },
          p: 0,
          findDOMNode: null
        }, REACT_PORTAL_TYPE = /* @__PURE__ */ Symbol.for("react.portal"), ReactSharedInternals = React2.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
        "function" === typeof Map && null != Map.prototype && "function" === typeof Map.prototype.forEach && "function" === typeof Set && null != Set.prototype && "function" === typeof Set.prototype.clear && "function" === typeof Set.prototype.forEach || console.error(
          "React depends on Map and Set built-in types. Make sure that you load a polyfill in older browsers. https://reactjs.org/link/react-polyfills"
        );
        exports.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = Internals;
        exports.createPortal = function(children, container) {
          var key = 2 < arguments.length && void 0 !== arguments[2] ? arguments[2] : null;
          if (!container || 1 !== container.nodeType && 9 !== container.nodeType && 11 !== container.nodeType)
            throw Error("Target container is not a DOM element.");
          return createPortal$1(children, container, null, key);
        };
        exports.flushSync = function(fn) {
          var previousTransition = ReactSharedInternals.T, previousUpdatePriority = Internals.p;
          try {
            if (ReactSharedInternals.T = null, Internals.p = 2, fn)
              return fn();
          } finally {
            ReactSharedInternals.T = previousTransition, Internals.p = previousUpdatePriority, Internals.d.f() && console.error(
              "flushSync was called from inside a lifecycle method. React cannot flush when React is already rendering. Consider moving this call to a scheduler task or micro task."
            );
          }
        };
        exports.preconnect = function(href, options) {
          "string" === typeof href && href ? null != options && "object" !== typeof options ? console.error(
            "ReactDOM.preconnect(): Expected the `options` argument (second) to be an object but encountered %s instead. The only supported option at this time is `crossOrigin` which accepts a string.",
            getValueDescriptorExpectingEnumForWarning(options)
          ) : null != options && "string" !== typeof options.crossOrigin && console.error(
            "ReactDOM.preconnect(): Expected the `crossOrigin` option (second argument) to be a string but encountered %s instead. Try removing this option or passing a string value instead.",
            getValueDescriptorExpectingObjectForWarning(options.crossOrigin)
          ) : console.error(
            "ReactDOM.preconnect(): Expected the `href` argument (first) to be a non-empty string but encountered %s instead.",
            getValueDescriptorExpectingObjectForWarning(href)
          );
          "string" === typeof href && (options ? (options = options.crossOrigin, options = "string" === typeof options ? "use-credentials" === options ? options : "" : void 0) : options = null, Internals.d.C(href, options));
        };
        exports.prefetchDNS = function(href) {
          if ("string" !== typeof href || !href)
            console.error(
              "ReactDOM.prefetchDNS(): Expected the `href` argument (first) to be a non-empty string but encountered %s instead.",
              getValueDescriptorExpectingObjectForWarning(href)
            );
          else if (1 < arguments.length) {
            var options = arguments[1];
            "object" === typeof options && options.hasOwnProperty("crossOrigin") ? console.error(
              "ReactDOM.prefetchDNS(): Expected only one argument, `href`, but encountered %s as a second argument instead. This argument is reserved for future options and is currently disallowed. It looks like the you are attempting to set a crossOrigin property for this DNS lookup hint. Browsers do not perform DNS queries using CORS and setting this attribute on the resource hint has no effect. Try calling ReactDOM.prefetchDNS() with just a single string argument, `href`.",
              getValueDescriptorExpectingEnumForWarning(options)
            ) : console.error(
              "ReactDOM.prefetchDNS(): Expected only one argument, `href`, but encountered %s as a second argument instead. This argument is reserved for future options and is currently disallowed. Try calling ReactDOM.prefetchDNS() with just a single string argument, `href`.",
              getValueDescriptorExpectingEnumForWarning(options)
            );
          }
          "string" === typeof href && Internals.d.D(href);
        };
        exports.preinit = function(href, options) {
          "string" === typeof href && href ? null == options || "object" !== typeof options ? console.error(
            "ReactDOM.preinit(): Expected the `options` argument (second) to be an object with an `as` property describing the type of resource to be preinitialized but encountered %s instead.",
            getValueDescriptorExpectingEnumForWarning(options)
          ) : "style" !== options.as && "script" !== options.as && console.error(
            'ReactDOM.preinit(): Expected the `as` property in the `options` argument (second) to contain a valid value describing the type of resource to be preinitialized but encountered %s instead. Valid values for `as` are "style" and "script".',
            getValueDescriptorExpectingEnumForWarning(options.as)
          ) : console.error(
            "ReactDOM.preinit(): Expected the `href` argument (first) to be a non-empty string but encountered %s instead.",
            getValueDescriptorExpectingObjectForWarning(href)
          );
          if ("string" === typeof href && options && "string" === typeof options.as) {
            var as = options.as, crossOrigin = getCrossOriginStringAs(as, options.crossOrigin), integrity = "string" === typeof options.integrity ? options.integrity : void 0, fetchPriority = "string" === typeof options.fetchPriority ? options.fetchPriority : void 0;
            "style" === as ? Internals.d.S(
              href,
              "string" === typeof options.precedence ? options.precedence : void 0,
              {
                crossOrigin,
                integrity,
                fetchPriority
              }
            ) : "script" === as && Internals.d.X(href, {
              crossOrigin,
              integrity,
              fetchPriority,
              nonce: "string" === typeof options.nonce ? options.nonce : void 0
            });
          }
        };
        exports.preinitModule = function(href, options) {
          var encountered = "";
          "string" === typeof href && href || (encountered += " The `href` argument encountered was " + getValueDescriptorExpectingObjectForWarning(href) + ".");
          void 0 !== options && "object" !== typeof options ? encountered += " The `options` argument encountered was " + getValueDescriptorExpectingObjectForWarning(options) + "." : options && "as" in options && "script" !== options.as && (encountered += " The `as` option encountered was " + getValueDescriptorExpectingEnumForWarning(options.as) + ".");
          if (encountered)
            console.error(
              "ReactDOM.preinitModule(): Expected up to two arguments, a non-empty `href` string and, optionally, an `options` object with a valid `as` property.%s",
              encountered
            );
          else
            switch (encountered = options && "string" === typeof options.as ? options.as : "script", encountered) {
              case "script":
                break;
              default:
                encountered = getValueDescriptorExpectingEnumForWarning(encountered), console.error(
                  'ReactDOM.preinitModule(): Currently the only supported "as" type for this function is "script" but received "%s" instead. This warning was generated for `href` "%s". In the future other module types will be supported, aligning with the import-attributes proposal. Learn more here: (https://github.com/tc39/proposal-import-attributes)',
                  encountered,
                  href
                );
            }
          if ("string" === typeof href)
            if ("object" === typeof options && null !== options) {
              if (null == options.as || "script" === options.as)
                encountered = getCrossOriginStringAs(
                  options.as,
                  options.crossOrigin
                ), Internals.d.M(href, {
                  crossOrigin: encountered,
                  integrity: "string" === typeof options.integrity ? options.integrity : void 0,
                  nonce: "string" === typeof options.nonce ? options.nonce : void 0
                });
            } else null == options && Internals.d.M(href);
        };
        exports.preload = function(href, options) {
          var encountered = "";
          "string" === typeof href && href || (encountered += " The `href` argument encountered was " + getValueDescriptorExpectingObjectForWarning(href) + ".");
          null == options || "object" !== typeof options ? encountered += " The `options` argument encountered was " + getValueDescriptorExpectingObjectForWarning(options) + "." : "string" === typeof options.as && options.as || (encountered += " The `as` option encountered was " + getValueDescriptorExpectingObjectForWarning(options.as) + ".");
          encountered && console.error(
            'ReactDOM.preload(): Expected two arguments, a non-empty `href` string and an `options` object with an `as` property valid for a `<link rel="preload" as="..." />` tag.%s',
            encountered
          );
          if ("string" === typeof href && "object" === typeof options && null !== options && "string" === typeof options.as) {
            encountered = options.as;
            var crossOrigin = getCrossOriginStringAs(
              encountered,
              options.crossOrigin
            );
            Internals.d.L(href, encountered, {
              crossOrigin,
              integrity: "string" === typeof options.integrity ? options.integrity : void 0,
              nonce: "string" === typeof options.nonce ? options.nonce : void 0,
              type: "string" === typeof options.type ? options.type : void 0,
              fetchPriority: "string" === typeof options.fetchPriority ? options.fetchPriority : void 0,
              referrerPolicy: "string" === typeof options.referrerPolicy ? options.referrerPolicy : void 0,
              imageSrcSet: "string" === typeof options.imageSrcSet ? options.imageSrcSet : void 0,
              imageSizes: "string" === typeof options.imageSizes ? options.imageSizes : void 0,
              media: "string" === typeof options.media ? options.media : void 0
            });
          }
        };
        exports.preloadModule = function(href, options) {
          var encountered = "";
          "string" === typeof href && href || (encountered += " The `href` argument encountered was " + getValueDescriptorExpectingObjectForWarning(href) + ".");
          void 0 !== options && "object" !== typeof options ? encountered += " The `options` argument encountered was " + getValueDescriptorExpectingObjectForWarning(options) + "." : options && "as" in options && "string" !== typeof options.as && (encountered += " The `as` option encountered was " + getValueDescriptorExpectingObjectForWarning(options.as) + ".");
          encountered && console.error(
            'ReactDOM.preloadModule(): Expected two arguments, a non-empty `href` string and, optionally, an `options` object with an `as` property valid for a `<link rel="modulepreload" as="..." />` tag.%s',
            encountered
          );
          "string" === typeof href && (options ? (encountered = getCrossOriginStringAs(
            options.as,
            options.crossOrigin
          ), Internals.d.m(href, {
            as: "string" === typeof options.as && "script" !== options.as ? options.as : void 0,
            crossOrigin: encountered,
            integrity: "string" === typeof options.integrity ? options.integrity : void 0
          })) : Internals.d.m(href));
        };
        exports.requestFormReset = function(form) {
          Internals.d.r(form);
        };
        exports.unstable_batchedUpdates = function(fn, a) {
          return fn(a);
        };
        exports.useFormState = function(action, initialState, permalink) {
          return resolveDispatcher().useFormState(action, initialState, permalink);
        };
        exports.useFormStatus = function() {
          return resolveDispatcher().useHostTransitionStatus();
        };
        exports.version = "19.2.8";
        "undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ && "function" === typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop && __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop(Error());
      })();
    }
  });

  // ../../../../../../opt/npm-tools/node_modules/react-dom/index.js
  var require_react_dom = __commonJS({
    "../../../../../../opt/npm-tools/node_modules/react-dom/index.js"(exports, module) {
      "use strict";
      if (false) {
        checkDCE();
        module.exports = null;
      } else {
        module.exports = require_react_dom_development();
      }
    }
  });

  // ../../src/scouting/ui.js
  var import_react = __toESM(require_react());
  var import_react_dom = __toESM(require_react_dom());

  // ../../src/scouting/db.js
  var DB_NAME = "os-fenix-scouting";
  var DB_VERSION = 2;
  var STORES = ["teams", "players", "seasons", "competitions", "fixtures", "matches", "ratings", "trash", "kv"];
  var dbPromise = null;
  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (typeof window === "undefined" || !window.indexedDB) {
        reject(new Error("IndexedDB no disponible"));
        return;
      }
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        STORES.forEach((s) => {
          if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: "id" });
        });
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => {
        dbPromise = null;
        reject(req.error);
      };
    });
    return dbPromise;
  }
  var wrap = (r) => new Promise((res, rej) => {
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  async function get(store, id) {
    const db = await openDb();
    return wrap(db.transaction(store).objectStore(store).get(id));
  }

  // ../../src/scouting/analysis.js
  var INTERCEPT_RATIO = 0.1;
  function reactSummary(a) {
    if (!a) return null;
    const n = a[0], none = a[2], mov = a[3], quiet = n + none, all2 = quiet + mov;
    if (!all2) return null;
    return { n: quiet, avgMs: n ? Math.round(a[1] / n * 1e3 / 60) : null, noneRate: quiet ? none / quiet : null, movingRate: mov / all2, total: all2, hist: a.slice(4) };
  }
  function blankPlayer(pi, p) {
    return { pi, nick: p.nick, nation: p.nation, team: p.team, goals: 0, assists: 0, ownGoals: 0, kicks: 0, shotsOT: 0, passesCompleted: 0, passesReceived: 0, passesFailed: 0, turnovers: 0, recoveries: 0, interceptions: 0, blocks: 0, keyPasses: 0, goalInvolvements: 0, consecutive: 0, sx: 0, sy: 0, blockKi: [] };
  }
  function analyzePart(part) {
    if (!part) return null;
    const P = part.players.map((p, i) => {
      const b = blankPlayer(i, p);
      const tot = (part.ticks | 0) / 60;
      b.playedSec = p.sec != null ? p.sec : null;
      {
        const rc = part.react && part.react[i];
        if (rc) b.react = { mate: reactSummary(rc.m), rival: reactSummary(rc.r) };
      }
      b.played = p.sec != null && tot > 0 ? Math.max(0, Math.min(1, p.sec / tot)) : 1;
      return b;
    });
    const teamOf = (i) => {
      const t = part.players[i] && part.players[i].team;
      return t === "R" || t === "B" ? t : null;
    };
    const shotKi = new Set(part.shots.filter((s) => s[1] >= 0).map((s) => s[1]));
    const goalKi = new Set(part.goals.filter((g) => g.ki >= 0 && !g.own).map((g) => g.ki));
    const goalKiAll = new Set(part.goals.filter((g) => g.ki >= 0).map((g) => g.ki));
    (part.breaks || []).forEach((k) => goalKiAll.add(k));
    const xs = part.kicks.map((k) => k[1]);
    const width = xs.length >= 10 ? Math.max.apply(null, xs) - Math.min.apply(null, xs) : 0;
    const dMin = width * INTERCEPT_RATIO;
    const pairs = {}, lost = {};
    let passesDerived = 0, unclassified = 0;
    part.goals.forEach((g) => {
      if (g.own) {
        if (P[g.s]) P[g.s].ownGoals++;
        return;
      }
      if (P[g.s]) {
        P[g.s].goals++;
        P[g.s].goalInvolvements++;
      }
      if (g.a >= 0 && P[g.a]) {
        P[g.a].assists++;
        P[g.a].goalInvolvements++;
      }
    });
    part.shots.forEach((s) => {
      if (P[s[0]]) P[s[0]].shotsOT++;
    });
    for (let i = 0; i < part.kicks.length; i++) {
      const c = part.kicks[i];
      if (P[c[0]]) {
        P[c[0]].kicks++;
        P[c[0]].sx += c[1];
        P[c[0]].sy += c[2];
      }
      if (i === 0) continue;
      const pr = part.kicks[i - 1];
      const a = pr[0], b = c[0];
      if (a === b) {
        if (P[a]) P[a].consecutive++;
        continue;
      }
      const ta = teamOf(a), tb = teamOf(b);
      if (!ta || !tb) {
        unclassified++;
        continue;
      }
      if (ta === tb) {
        P[a].passesCompleted++;
        P[b].passesReceived++;
        passesDerived++;
        const k = a + ">" + b;
        pairs[k] = (pairs[k] || 0) + 1;
        let j = i;
        while (j + 1 < part.kicks.length && part.kicks[j + 1][0] === b) j++;
        for (let q = i; q <= j; q++) {
          if (shotKi.has(q) || goalKi.has(q)) {
            P[a].keyPasses++;
            break;
          }
        }
        continue;
      }
      if (goalKiAll.has(i - 1)) continue;
      const wasShot = shotKi.has(i - 1);
      P[a].turnovers++;
      if (!wasShot) P[a].passesFailed++;
      const lk = a + ">" + b;
      lost[lk] = (lost[lk] || 0) + 1;
      if (wasShot) {
        P[b].blocks++;
        P[b].blockKi.push(i);
        continue;
      }
      const dist = Math.hypot(c[1] - pr[1], c[2] - pr[2]);
      if (dMin > 0 && dist >= dMin) P[b].interceptions++;
      else P[b].recoveries++;
    }
    const mkTeam = (code) => {
      const mem = P.filter((p) => p.team === code);
      const sum = (k) => mem.reduce((s, p) => s + p[k], 0);
      const red = code === "R";
      const poss = red ? part.possRed : part.possBlue, possO = red ? part.possBlue : part.possRed;
      const t = {
        code,
        goals: red ? part.scoreRed : part.scoreBlue,
        goalsAgainst: red ? part.scoreBlue : part.scoreRed,
        shotsOT: sum("shotsOT"),
        kicks: sum("kicks"),
        passesCompleted: sum("passesCompleted"),
        passesFailed: sum("passesFailed"),
        turnovers: sum("turnovers"),
        recoveries: sum("recoveries"),
        interceptions: sum("interceptions"),
        blocks: sum("blocks"),
        keyPasses: sum("keyPasses"),
        assists: sum("assists"),
        possession: poss + possO > 0 ? poss / (poss + possO) : null,
        thirds: red ? part.thirds.slice() : part.thirds.slice().reverse(),
        players: mem.length
      };
      return t;
    };
    const R = mkTeam("R"), B = mkTeam("B");
    R.shotsOTAgainst = B.shotsOT;
    B.shotsOTAgainst = R.shotsOT;
    [R, B].forEach((t) => {
      t.conversion = t.shotsOT > 0 ? t.goals / t.shotsOT : null;
      t.savesImplied = Math.max(0, t.shotsOTAgainst - t.goalsAgainst);
      const att = t.passesCompleted + t.passesFailed;
      t.passAccuracy = att > 0 ? t.passesCompleted / att : null;
    });
    const T = { R, B };
    P.forEach((p) => {
      const t = T[p.team];
      if (!t) {
        p.offParticipation = null;
        p.defParticipation = null;
        p.kickShare = null;
        p.goalShare = null;
        p.passAccuracy = null;
        return;
      }
      const off = p.goals + p.assists + p.shotsOT + p.keyPasses;
      const goalsReal = P.filter((q) => q.team === p.team).reduce((s, q) => s + q.goals, 0);
      const offTeam = goalsReal + t.assists + t.shotsOT + t.keyPasses;
      const def = p.recoveries + p.interceptions + p.blocks, defTeam = t.recoveries + t.interceptions + t.blocks;
      p.offParticipation = offTeam > 0 ? off / offTeam : null;
      p.defParticipation = defTeam > 0 ? def / defTeam : null;
      p.kickShare = t.kicks > 0 ? p.kicks / t.kicks : null;
      p.goalShare = t.goals > 0 ? p.goalInvolvements / t.goals : null;
      const att = p.passesCompleted + p.passesFailed;
      p.passAccuracy = att > 0 ? p.passesCompleted / att : null;
      p.conversion = p.shotsOT > 0 ? p.goals / p.shotsOT : null;
    });
    const formations = detectRoles(part, P);
    R.formation = formations.R;
    B.formation = formations.B;
    const arr = (o) => Object.keys(o).map((k) => {
      const s = k.split(">");
      return { a: +s[0], b: +s[1], n: o[k] };
    });
    const engineGoalsR = part.goals.filter((g) => g.f === "R").length, engineGoalsB = part.goals.filter((g) => g.f === "B").length;
    const passesEngine = part.passesRed + part.passesBlue;
    const consistency = {
      scoreMatchesGoals: engineGoalsR === part.scoreRed && engineGoalsB === part.scoreBlue,
      passesMatch: part.spaceMode ? null : passesDerived === passesEngine,
      passesEngine,
      passesDerived,
      unclassifiedTransitions: unclassified,
      kicksMatch: part.kicks.length === part.kicksRed + part.kicksBlue
    };
    return { players: P, teams: T, pairs: arr(pairs), lost: arr(lost), consistency, spaceMode: part.spaceMode, ticks: part.ticks, stadium: part.stadium, score: [part.scoreRed, part.scoreBlue], goalsList: part.goals, names: part.players.map((p) => p.nick) };
  }
  function detectRoles(part, P) {
    const pos = part.pos && part.pos.t && part.pos.t.length >= 10 && part.pos.gx ? part.pos : null;
    const xsAll = part.kicks.map((k) => Math.abs(k[1]));
    let half = xsAll.length >= 6 ? Math.max(200, Math.max.apply(null, xsAll)) : 0;
    if (pos) half = Math.max(Math.abs(pos.gx[0]), Math.abs(pos.gx[1]), 50);
    const dirOf = (code) => {
      const xs = [];
      part.shots.forEach((sh) => {
        if (P[sh[0]] && P[sh[0]].team === code && sh[1] >= 0 && part.kicks[sh[1]]) xs.push(part.kicks[sh[1]][1]);
      });
      part.goals.forEach((g) => {
        if (g.f === code && !g.own && g.ki >= 0 && part.kicks[g.ki]) xs.push(part.kicks[g.ki][1]);
      });
      const m = xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
      if (half && xs.length && Math.abs(m) >= 0.3 * half) return { d: Math.sign(m), c: 3 };
      const mem = P.filter((p) => p.team === code && p.kicks >= 3);
      if (half && mem.length >= 3) {
        let best = 0;
        mem.forEach((p) => {
          const mx = p.sx / p.kicks;
          if (Math.abs(mx) > Math.abs(best)) best = mx;
        });
        if (Math.abs(best) >= 0.25 * half) return { d: -Math.sign(best), c: 2 };
      }
      if (xs.length && Math.abs(m) > 20) return { d: Math.sign(m), c: 1 };
      let n = 0, sx = 0;
      P.forEach((p) => {
        if (p.team === code) {
          n += p.kicks;
          sx += p.sx;
        }
      });
      return { d: n && Math.abs(sx / n) > 20 ? Math.sign(sx / n) : 0, c: 0 };
    };
    const dir = {};
    {
      const R = dirOf("R"), B = dirOf("B");
      let dr = R.d, db = B.d;
      if (dr && db && dr === db) {
        if (R.c >= B.c) db = -dr;
        else dr = -db;
      }
      if (!dr && db) dr = -db;
      if (!db && dr) db = -dr;
      dir.R = dr;
      dir.B = db;
    }
    if (pos) {
      const d0 = Math.sign(pos.gx[1] - pos.gx[0]);
      dir.R = d0;
      dir.B = -d0;
    }
    const form = {};
    const cl = (v) => Math.max(-1, Math.min(1, v));
    const classify = (arr) => {
      const out = /* @__PURE__ */ new Map();
      if (!arr.length) return out;
      const L = arr.slice().sort((x, y) => x.depth - y.depth);
      const second = L[1] ? L[1].depth : null, gap0 = second != null ? second - L[0].depth : 1;
      const isGK = L.length >= 3 && (L[0].n == null || L[0].n >= 2) && (L[0].depth <= -0.45 && (gap0 >= 0.12 || L[0].depth <= -0.7) || L[0].depth < 0 && gap0 >= 0.45);
      const field = isGK ? L.slice(1) : L;
      const c = field.length ? field.reduce((a, x) => a + x.depth, 0) / field.length : 0;
      const shift = 0.7 * c;
      if (isGK) out.set(L[0].k, { role: "GK", depth: L[0].depth });
      field.forEach((x) => {
        const d = cl(x.depth - shift);
        out.set(x.k, { role: d < -0.12 ? "DEF" : d > 0.22 ? "FWD" : "MID", depth: d });
      });
      if (!isGK && field.length >= 3 && !field.some((x) => out.get(x.k).role === "DEF")) out.get(field[0].k).role = "DEF";
      return out;
    };
    const nb = part.kicks.length >= 60 ? 3 : part.kicks.length >= 30 ? 2 : 1;
    const nK = part.kicks.length, lo = (bi) => Math.floor(nK * bi / nb);
    const Tend = pos ? pos.t[pos.t.length - 1] + 60 : 0, tlo = (bi) => Tend * bi / nb;
    const blockOf = (ki) => {
      if (pos && part.kicks[ki] && part.kicks[ki][3] != null) return Math.min(nb - 1, Math.floor(part.kicks[ki][3] / (Tend / nb)));
      for (let bi = nb - 1; bi >= 0; bi--) if (ki >= lo(bi)) return bi;
      return 0;
    };
    const pdep = (p, a, b, code) => {
      const arr = pos.p[p.pi];
      if (!arr) return null;
      let n = 0, sx = 0;
      for (let i = 0; i < pos.t.length; i++) {
        if (pos.t[i] < a || pos.t[i] >= b) continue;
        const x = arr[2 * i];
        if (x == null) continue;
        n++;
        sx += x;
      }
      return n ? { n, d: cl(dir[code] * (sx / n) / half) } : null;
    };
    ["R", "B"].forEach((code) => {
      const mem = P.filter((p) => p.team === code);
      mem.forEach((p) => {
        p.depth = null;
        p.role = null;
        p.roleMix = null;
        p.gaResp = null;
        p.saves = null;
      });
      if (!dir[code] || !half) {
        form[code] = null;
        return;
      }
      const rated = pos ? mem.filter((p) => {
        const q = pdep(p, 0, Infinity, code);
        return q && q.n >= 3;
      }) : mem.filter((p) => p.kicks >= 1);
      const full = classify(rated.map((p) => {
        if (pos) {
          const q = pdep(p, 0, Infinity, code);
          return { k: p, depth: q.d, n: q.n };
        }
        return { k: p, depth: cl(dir[code] * (p.sx / p.kicks) / half), n: p.kicks };
      }));
      rated.forEach((p) => {
        const r = full.get(p);
        p.depth = r.depth;
        p.role = r.role;
      });
      const gkBlocks = /* @__PURE__ */ new Map();
      if (nb > 1 && rated.length >= 2) {
        const acc = /* @__PURE__ */ new Map();
        rated.forEach((p) => acc.set(p, {}));
        for (let bi = 0; bi < nb; bi++) {
          const st = /* @__PURE__ */ new Map();
          if (!pos) for (let i = lo(bi); i < lo(bi + 1); i++) {
            const k = part.kicks[i], p = P[k[0]];
            if (!p || !acc.has(p)) continue;
            const q = st.get(p) || { n: 0, sx: 0 };
            q.n++;
            q.sx += k[1];
            st.set(p, q);
          }
          const arr = [];
          if (pos) rated.forEach((p) => {
            const q = pdep(p, tlo(bi), tlo(bi + 1), code);
            if (q && q.n >= 3) arr.push({ k: p, depth: q.d, n: q.n });
          });
          else st.forEach((q, p) => {
            if (q.n >= 2) arr.push({ k: p, depth: cl(dir[code] * (q.sx / q.n) / half), n: q.n });
          });
          if (arr.length < 2) continue;
          const res = classify(arr);
          arr.forEach((x) => {
            const r = res.get(x.k);
            const a = acc.get(x.k);
            const e = a[r.role] || (a[r.role] = { n: 0, d: 0 });
            e.n += x.n;
            e.d += r.depth * x.n;
            if (r.role === "GK") gkBlocks.set(x.k, (gkBlocks.get(x.k) || []).concat(bi));
          });
        }
        rated.forEach((p) => {
          const a = acc.get(p), tot = Object.keys(a).reduce((s, k) => s + a[k].n, 0);
          if (!tot) return;
          const mix = Object.keys(a).map((k) => ({ role: k, share: a[k].n / tot, depth: a[k].d / a[k].n })).filter((m) => m.share >= 0.25);
          if (!mix.length) return;
          const whole = p.role;
          mix.sort((x, y) => y.share - x.share || (y.role === whole) - (x.role === whole));
          const sum = mix.reduce((s, m) => s + m.share, 0);
          p.role = mix[0].role;
          p.depth = mix[0].depth;
          if (mix.length > 1) p.roleMix = mix.map((m) => ({ role: m.role, share: m.share / sum, depth: m.depth }));
        });
      } else rated.forEach((p) => {
        if (p.role === "GK") gkBlocks.set(p, [0]);
      });
      gkBlocks.forEach((bl, p) => {
        let n = 0;
        const unk = [];
        part.goals.forEach((g) => {
          if (g.f === code) return;
          if (g.ki >= 0) {
            if (bl.includes(blockOf(g.ki))) n++;
          } else unk.push(g);
        });
        p.gaResp = n + unk.length * (bl.length / nb);
        p.saves = (p.blockKi || []).filter((ki) => bl.includes(blockOf(ki))).length;
      });
      const c = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
      rated.forEach((p) => {
        c[p.role]++;
      });
      form[code] = { GK: c.GK, DEF: c.DEF, MID: c.MID, FWD: c.FWD, text: (c.GK ? "Portero + " : "") + [c.DEF, c.MID, c.FWD].join("-"), dir: dir[code] };
    });
    return form;
  }

  // ../../src/scouting/model.js
  var FOCUS = "";
  try {
    FOCUS = localStorage.getItem("sc.focus") || "";
  } catch (e) {
    FOCUS = "";
  }
  var RMODE = "auto";
  try {
    RMODE = localStorage.getItem("sc.ratingMode") === "manual" ? "manual" : "auto";
  } catch (e) {
    RMODE = "auto";
  }

  // stubs_extras.js
  async function sendBytes(name, mime, b64, dest, share) {
    (window.__saved = window.__saved || []).push({ name, mime, b64, dest });
    return true;
  }

  // ../../src/scouting/ui.js
  function bytesToB64(u) {
    let s = "";
    for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
    return btoa(s);
  }
  async function saveFile(name, mime, bytes) {
    await sendBytes(name, mime, bytesToB64(bytes), "downloads", false);
    const native = !!(typeof window !== "undefined" && window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    toast("\u2713 " + (native ? "Guardado en Descargas: " : "Descargado: ") + name);
  }
  function toast(msg, action) {
    try {
      document.querySelectorAll(".sc-toast").forEach((x) => x.remove());
      const t = document.createElement("div");
      t.className = "sc-toast";
      const sp = document.createElement("span");
      sp.textContent = msg;
      t.appendChild(sp);
      const kill = () => {
        t.classList.remove("show");
        setTimeout(() => t.remove(), 300);
      };
      if (action) {
        const b = document.createElement("button");
        b.className = "sc-toast-act";
        b.textContent = action.label || "Deshacer";
        b.onclick = () => {
          try {
            action.fn();
          } finally {
            kill();
          }
        };
        t.appendChild(b);
      }
      document.body.appendChild(t);
      setTimeout(() => t.classList.add("show"), 10);
      setTimeout(kill, action ? 7e3 : String(msg).startsWith("\u2713") ? 5e3 : 2400);
    } catch (e) {
    }
  }

  // ../../src/scouting/xg.js
  var nn = (s) => String(s == null ? "" : s).trim().toLowerCase();
  var normNick2 = nn;
  var posOf = (part) => part && part.pos && part.pos.t && part.pos.t.length >= 10 && part.pos.gx ? part.pos : null;
  var GOAL_HALF = 64;
  function partXg(part) {
    const pos = posOf(part);
    if (!pos) return null;
    const half = Math.abs(pos.gx[1] - pos.gx[0]) / 2 || 1;
    const seen = /* @__PURE__ */ new Set();
    const list = [];
    const add = (pIdx, ki, goal) => {
      if (seen.has(ki) || !part.kicks[ki] || !part.players[pIdx]) return;
      seen.add(ki);
      const team = part.players[pIdx].team;
      if (team !== "R" && team !== "B") return;
      const k = part.kicks[ki];
      const gxT = team === "R" ? pos.gx[1] : pos.gx[0];
      const dx = Math.max(6, Math.abs(gxT - k[1]));
      const ang = Math.abs(Math.atan2(GOAL_HALF - k[2], dx) - Math.atan2(-GOAL_HALF - k[2], dx));
      let xg = 0.03 + 0.8 * Math.pow(ang / Math.PI, 1.2) * (1 - 0.45 * Math.min(1, dx / (1.6 * half)));
      let near = 0;
      const t = k[3];
      if (t != null) {
        let j = 0;
        while (j < pos.t.length - 1 && pos.t[j] < t) j++;
        part.players.forEach((q, qi) => {
          if (q.team && q.team !== team && q.team !== "RB" && pos.p[qi] && pos.p[qi][2 * j] != null) {
            const qx = pos.p[qi][2 * j], qy = pos.p[qi][2 * j + 1];
            if ((qx - k[1]) * (gxT - qx) > 0 && Math.abs(qy - k[2] * (1 - (qx - k[1]) / (gxT - k[1] || 1))) < 28 && Math.abs(gxT - qx) > 4) near++;
          }
        });
      }
      xg *= Math.pow(0.82, Math.min(near, 3));
      xg = Math.max(0.02, Math.min(0.92, xg));
      list.push({ p: pIdx, team, ki, xg, goal, t });
    };
    part.shots.forEach((s) => add(s[0], s[1], false));
    part.goals.forEach((g) => {
      if (!g.own) add(g.s, g.ki, true);
    });
    part.goals.forEach((g) => {
      const e = list.find((x) => x.ki === g.ki);
      if (e && !g.own) e.goal = true;
    });
    const tot = { R: 0, B: 0 }, by = {};
    list.forEach((s) => {
      tot[s.team] += s.xg;
      const nk = normNick2(part.players[s.p].nick);
      by[nk] = (by[nk] || 0) + s.xg;
    });
    return { R: tot.R, B: tot.B, by, shots: list };
  }

  // ../../src/scouting/hl/events.js
  var TYPES = {
    goal: { label: "Gol", short: "Goles", imp: 5, color: "#C89A3D" },
    save: { label: "Parada", short: "Paradas", imp: 4, color: "#4CAF7A" },
    chance: { label: "Ocasi\xF3n clara", short: "Ocasiones claras", imp: 3, color: "#E0803A" },
    counter: { label: "Contraataque", short: "Contraataques", imp: 3, color: "#B06BD6" },
    attack: { label: "Ataque peligroso", short: "Ataques", imp: 2, color: "#F29E4C" },
    dribble: { label: "Regate", short: "Regates", imp: 3, color: "#EC5F9A" },
    combo: { label: "Pared", short: "Paredes", imp: 2, color: "#26A69A" },
    block: { label: "Bloqueo defensivo", short: "Defensa", imp: 3, color: "#5B8DEF" },
    shot: { label: "Tiro a puerta", short: "Tiros", imp: 2, color: "#9aa0a6" }
  };
  var NOT_DETECTABLE = "Los regates se detectan solo con la pista completa de posiciones (an\xE1lisis nuevos); otras jugadas individuales sin tiro no se detectan.";
  var TPS = 60;
  var side = (t) => t === "B" ? "B" : "R";
  var clockOf = (tick3) => {
    const s = Math.max(0, Math.floor(tick3 / TPS));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  };
  function frameOfKick(k, offs) {
    if (k[4] != null) return { f: k[4], replay: replayIdx(k[3], offs), exact: true };
    const r = replayIdx(k[3], offs);
    const o = offs && offs[r] != null ? offs[r] : 0;
    return { f: k[3] - o, replay: r, exact: false };
  }
  function replayIdx(tick3, offs) {
    let r = 0;
    if (offs) offs.forEach((o, i) => {
      if (o <= tick3) r = i;
    });
    return r;
  }
  function crossing(part, k) {
    const hl = part.hl;
    const dflt = 50;
    if (!hl || !hl.t || !hl.gx) return { dt: dflt, found: false };
    const line = Math.min(Math.abs(hl.gx[0]), Math.abs(hl.gx[1]));
    for (let i = 0; i < hl.t.length; i++) {
      if (hl.t[i] < k[3] - 6) continue;
      if (hl.t[i] > k[3] + 360) break;
      const x = hl.b[2 * i];
      if (x == null) continue;
      if (Math.abs(x) >= line) return { dt: Math.max(0, hl.t[i] - k[3]), found: true };
    }
    return { dt: dflt, found: false };
  }
  function detectEvents(part, an) {
    const out = { events: [], counts: {}, exact: true, notes: [NOT_DETECTABLE] };
    if (!part || !part.kicks || !part.kicks.length) return out;
    const P = part.players || [], K = part.kicks, offs = part.offs || null;
    const roleOf = (nick) => {
      const r = (an && an.players || []).find((p) => p.nick === nick);
      return r ? r.roleMix && r.roleMix.some((q) => q.role === "GK") ? "GK" : r.role : null;
    };
    const xgBy = /* @__PURE__ */ new Map();
    try {
      const x = partXg(part);
      if (x) x.shots.forEach((s) => xgBy.set(s.ki, s.xg));
    } catch (e) {
    }
    const half = part.hl && part.hl.gx ? Math.abs(part.hl.gx[1] - part.hl.gx[0]) / 2 : Math.max(1, ...K.map((k) => Math.abs(k[1])));
    const push = (e) => {
      out.events.push(e);
      out.counts[e.type] = (out.counts[e.type] || 0) + 1;
      if (!e.exact) out.exact = false;
    };
    const spd = (k) => k && k[5] != null ? Math.round(k[5]) / 100 : null;
    const goalKi = /* @__PURE__ */ new Set();
    const brk = new Set(part.breaks || []);
    const endFrame = (ki) => {
      let j = ki, n = 0;
      while (j + 1 < K.length && !brk.has(j) && K[j + 1][3] != null && K[j][3] != null && K[j + 1][3] - K[j][3] <= 150 && n < 14) {
        j++;
        n++;
      }
      return frameOfKick(K[j], offs).f + 60;
    };
    const nGoals = (part.goals || []).length;
    let lead = 0;
    (part.goals || []).forEach((g, gi) => {
      const k = K[g.ki];
      if (g.ki < 0 || !k || k[3] == null) return;
      goalKi.add(g.ki);
      const fr = frameOfKick(k, offs);
      const cr = crossing(part, k);
      const f = fr.f + cr.dt;
      const scorer = P[g.s] && P[g.s].nick;
      const assist = g.a >= 0 && P[g.a] ? P[g.a].nick : "";
      const before = lead;
      lead += g.f === "R" ? 1 : -1;
      const mine = g.f === "R" ? 1 : -1;
      let tag = "";
      if (!g.own) {
        if (before === 0 && Math.abs(lead) === 1) tag = "Gol que abre el marcador";
        else if (lead === 0) tag = "Gol del empate";
        else if (before * mine < 0 && lead * mine > 0) tag = "Gol de la remontada";
        else if (gi === nGoals - 1 && Math.abs(lead) === 1) tag = "Gol de la victoria";
      }
      push({ id: "g" + gi + "-" + f, type: "goal", f, ms: f * 1e3 / TPS, tick: k[3] + cr.dt, team: side(g.f), players: [scorer, assist].filter(Boolean), who: scorer || "", assist, own: !!g.own, sc: g.sc, tag, importance: g.own ? 4 : 5, confidence: 1, exact: fr.exact, replay: fr.replay, label: g.own ? "Autogol" : "Gol", detail: (scorer || "") + (assist ? " \xB7 asistencia de " + assist : ""), x: k[1], kickF: fr.f, crossed: cr.found, ki: g.ki, speed: spd(k), fEnd: f + 150 });
    });
    const shots = part.shots || [];
    shots.forEach((sh, si) => {
      const ki = sh[1];
      if (ki < 0 || goalKi.has(ki) || !K[ki] || K[ki][3] == null) return;
      const shooter = P[sh[0]];
      if (!shooter || shooter.team !== "R" && shooter.team !== "B") return;
      const sd = side(shooter.team);
      const fr = frameOfKick(K[ki], offs);
      const nx = K[ki + 1];
      const p2 = nx ? P[nx[0]] : null;
      let type = "shot", stopper = "", conf = 0.9;
      if (p2 && (p2.team === "R" || p2.team === "B") && side(p2.team) !== sd && nx[3] - K[ki][3] <= 240) {
        type = roleOf(p2.nick) === "GK" ? "save" : "block";
        stopper = p2.nick;
        conf = type === "save" ? 0.85 : 0.75;
      }
      const xg = xgBy.get(ki) || 0;
      if (type === "shot" && xg >= 0.3) {
        type = "chance";
        conf = 0.65;
      }
      const T2 = TYPES[type];
      const dtE = type === "save" || type === "block" ? Math.max(15, Math.min(150, nx[3] - K[ki][3])) : 20;
      push({ id: type[0] + si + "-" + fr.f, type, f: fr.f + dtE, ms: (fr.f + dtE) * 1e3 / TPS, tick: K[ki][3] + dtE, team: type === "save" || type === "block" ? side(p2.team) : sd, players: [type === "save" || type === "block" ? stopper : shooter.nick, shooter.nick].filter(Boolean), who: type === "save" || type === "block" ? stopper : shooter.nick, shooter: shooter.nick, stopper, importance: T2.imp + (xg >= 0.5 && type !== "shot" ? 1 : 0), confidence: conf, exact: fr.exact, replay: fr.replay, label: T2.label, detail: type === "save" ? "Parada de " + stopper + " a " + shooter.nick : type === "block" ? stopper + " bloquea el tiro de " + shooter.nick : shooter.nick, x: K[ki][1], xg, kickF: fr.f, speed: spd(K[ki]), ki, fEnd: Math.max(fr.f + dtE, endFrame(ki)) });
    });
    const seenC = /* @__PURE__ */ new Set();
    const shotKis = shots.map((s) => s[1]).concat((part.goals || []).filter((g) => !g.own).map((g) => g.ki));
    shotKis.forEach((ki) => {
      const k = K[ki];
      if (!k || k[3] == null || !P[k[0]]) return;
      const tm = P[k[0]].team;
      if (tm !== "R" && tm !== "B") return;
      let a = ki;
      while (a > 0 && !brk.has(a - 1) && P[K[a - 1][0]] && P[K[a - 1][0]].team === tm && K[a][3] - K[a - 1][3] <= 150) a--;
      const prev = K[a - 1];
      if (!prev || !P[prev[0]] || P[prev[0]].team !== "R" && P[prev[0]].team !== "B" || P[prev[0]].team === tm) return;
      const own = part.hl && part.hl.gx ? tm === "R" ? part.hl.gx[0] : part.hl.gx[1] : tm === "R" ? -half : half;
      const dir = own < 0 ? 1 : -1;
      const depth = (K[a][1] - own) * dir / (2 * half);
      const adv = (k[1] - own) * dir / (2 * half);
      if (depth > 0.3 || adv < 0.55 || k[3] - K[a][3] > 480 || k[3] - K[a][3] < 60) return;
      if (seenC.has(a)) return;
      seenC.add(a);
      const fr = frameOfKick(K[a], offs);
      const fe = frameOfKick(k, offs);
      push({ id: "c" + a + "-" + fr.f, type: "counter", f: fe.f, ms: fe.f * 1e3 / TPS, tick: k[3], f0: fr.f, team: side(tm), players: [P[K[a][0]].nick, P[k[0]].nick].filter((x, i, l) => l.indexOf(x) === i), who: P[k[0]].nick, importance: 3, confidence: 0.6, exact: fr.exact && fe.exact, replay: fe.replay, label: "Contraataque", detail: "Recuperaci\xF3n en campo propio y tiro en " + Math.round((k[3] - K[a][3]) / TPS) + " s", x: k[1], ki, fEnd: Math.max(fe.f, endFrame(ki)) });
    });
    const dRed = part.hl && part.hl.gx ? Math.sign(part.hl.gx[1] - part.hl.gx[0]) || 1 : 1;
    const nxk = (k, sd) => K[k][1] * (sd === "R" ? dRed : -dRed) / half;
    const shotSet = new Set(shotKis);
    for (let i = 0; i < K.length; ) {
      const pi = P[K[i][0]];
      if (!pi || pi.team !== "R" && pi.team !== "B" || K[i][3] == null) {
        i++;
        continue;
      }
      const sd = side(pi.team);
      let e = i;
      while (e + 1 < K.length && !brk.has(e) && K[e + 1][3] != null && K[e + 1][3] - K[e][3] <= 150 && P[K[e + 1][0]] && (P[K[e + 1][0]].team === "R" || P[K[e + 1][0]].team === "B") && side(P[K[e + 1][0]].team) === sd) e++;
      const len = e - i + 1;
      let shot = false;
      for (let k = i; k <= e + 1 && !shot; k++) if (shotSet.has(k)) shot = true;
      const mkA = (type, ki, k0, who, players, detail) => {
        const fe = frameOfKick(K[ki], offs);
        const f0 = frameOfKick(K[k0], offs);
        push({ id: type[0] + type[1] + ki + "-" + fe.f, type, f: fe.f, ms: fe.f * 1e3 / TPS, tick: K[ki][3], f0: f0.f, team: sd, players, who, importance: TYPES[type].imp, confidence: 0.5, exact: fe.exact && f0.exact, replay: fe.replay, label: TYPES[type].label, detail, x: K[ki][1], ki, fEnd: Math.max(fe.f, endFrame(ki)) });
      };
      if (!shot && len >= 4 && K[e][3] - K[i][3] <= 720 && nxk(e, sd) >= 0.35) mkA("attack", e, i, P[K[e][0]].nick, [...new Set(K.slice(i, e + 1).map((k) => P[k[0]].nick))], len + " toques seguidos hasta campo rival");
      else if (!shot && len >= 3) {
        for (let k = i; k + 2 <= e; k++) {
          if (K[k][0] === K[k + 2][0] && K[k][0] !== K[k + 1][0] && K[k + 2][3] - K[k][3] <= 150 && nxk(k + 2, sd) >= 0.1) {
            mkA("combo", k + 2, k, P[K[k][0]].nick + " + " + P[K[k + 1][0]].nick, [P[K[k][0]].nick, P[K[k + 1][0]].nick], "Pared entre " + P[K[k][0]].nick + " y " + P[K[k + 1][0]].nick);
            break;
          }
        }
      }
      i = e + 1;
    }
    const T = part.trk;
    if (T && T.t && T.f && T.p && T.t.length > 20) {
      const NS = T.t.length, gxA = T.gx[0] <= T.gx[1] ? 1 : -1;
      const pk = Object.keys(T.p).map(Number);
      const teamOf = (i) => P[i] && (P[i].team === "R" || P[i].team === "B") ? P[i].team : null;
      const at = (i, s2) => {
        const a2 = T.p[i];
        const x = a2 && a2[2 * s2];
        return x == null ? null : [x, a2[2 * s2 + 1]];
      };
      const dist = (a2, b2) => Math.hypot(a2[0] - b2[0], a2[1] - b2[1]);
      let run = null;
      const done = /* @__PURE__ */ new Set();
      const flush = (endS) => {
        if (!run || endS - run.s0 < 7) {
          run = null;
          return;
        }
        const c = run.i, tm = teamOf(c);
        const dir = tm === "R" ? gxA : -gxA;
        let passed = null;
        pk.forEach((o) => {
          if (passed || teamOf(o) === tm || !teamOf(o)) return;
          let near = -1, behind = -1;
          for (let q = run.s0; q <= endS; q++) {
            const pc = at(c, q), po = at(o, q);
            if (!pc || !po) continue;
            const d = dist(pc, po);
            if (d <= 48 && (po[0] - pc[0]) * dir > 0 && near < 0) near = q;
            if (near >= 0 && (po[0] - pc[0]) * dir < -10 && d <= 90) {
              behind = q;
              break;
            }
          }
          if (near >= 0 && behind > near && behind - near <= 14) passed = { o, q: behind };
        });
        if (passed && !done.has(run.s0)) {
          done.add(run.s0);
          const f = T.f[passed.q];
          const fe = T.f[Math.min(NS - 1, passed.q + 25)];
          push({ id: "d" + c + "-" + f, type: "dribble", f, ms: f * 1e3 / TPS, tick: T.t[passed.q], f0: T.f[run.s0], team: side(tm), players: [P[c].nick, P[passed.o].nick], who: P[c].nick, importance: 3, confidence: 0.55, exact: true, replay: replayIdx(T.t[passed.q], offs), label: "Regate", detail: P[c].nick + " deja atr\xE1s a " + P[passed.o].nick, x: 0, fEnd: fe });
        }
        run = null;
      };
      for (let s2 = 0; s2 < NS; s2++) {
        const b2 = [T.b[2 * s2], T.b[2 * s2 + 1]];
        let best = -1, bd = 1e9;
        pk.forEach((i) => {
          const p2 = at(i, s2);
          if (p2 && teamOf(i)) {
            const d = dist(p2, b2);
            if (d < bd) {
              bd = d;
              best = i;
            }
          }
        });
        const have = best >= 0 && bd <= 30;
        if (T.f[s2] != null && s2 && T.t[s2] - T.t[s2 - 1] > 12) {
          flush(s2 - 1);
        }
        if (have && run && run.i === best) run.miss = 0;
        else if (have) {
          flush(s2 - 1);
          run = { i: best, s0: s2, miss: 0 };
        } else if (run) {
          run.miss++;
          if (run.miss > 1) flush(s2 - 2);
        }
      }
      flush(NS - 1);
    }
    out.events.forEach((e) => {
      e.clock = clockOf(e.tick);
    });
    out.events.sort((a, b) => a.replay - b.replay || a.f - b.f);
    return out;
  }

  // ../../src/scouting/hl/select.js
  var DEFAULT_WIN = { goal: [6, 5], save: [4, 3.5], chance: [4.5, 3.5], counter: [3, 3.5], attack: [5.5, 3.5], combo: [4, 3], dribble: [4, 3.5], block: [4, 3.5], shot: [4, 3.5] };
  var TAIL = 1.2;
  var MAX_EXT = 6;
  var LOOSE = [1.5, 3];
  var SPIKE_WIN = { goal: [6, 2.5], own: [5, 2.5], save: [4, 2], block: [3.5, 1.5], shot: [3.5, 1.5] };
  var SPIKE_RANK = { save: 3, block: 2, chance: 1, shot: 1 };
  var DEFAULTS = { mode: "best", types: ["goal", "save", "chance", "counter", "block"], maxClips: 12, maxSeconds: 150, pre: null, post: null, team: "both", gap: 2.5 };
  var score = (e) => e.importance * 10 + e.confidence * 5 + (e.xg || 0) * 4 + (e.tag ? 3 : 0);
  var LEN = { short: [0.05, 30, 75], normal: [0.09, 45, 150], long: [0.14, 75, 240] };
  var SLOW_SEC = 9;
  var FADE_SEC = 0.4;
  function budgetFor(length, matchSec) {
    const [p, lo, hi] = LEN[length] || LEN.normal;
    const m = matchSec > 0 ? matchSec : 600;
    return Math.round(Math.max(lo, Math.min(hi, m * p)));
  }
  var clipCost = (c) => c.seconds + FADE_SEC + (c.slowGoals ? c.slowGoals.length * SLOW_SEC : 0);
  var totalCost = (clips) => clips.reduce((s, c) => s + clipCost(c), 0);
  function optionsFor(mode, custom) {
    const base = Object.assign({}, DEFAULTS, { mode });
    if (mode === "spike" || mode === "player") return Object.assign(base, { team: "both", slow: false, maxClips: 99, maxSeconds: 0 }, custom || {});
    if (mode === "goals") return Object.assign(base, { types: ["goal"], maxClips: 99, maxSeconds: 0 });
    if (mode === "full") return Object.assign(base, { types: ["goal", "save", "chance", "counter", "attack", "combo", "dribble", "block", "shot"], maxClips: 60, maxSeconds: 0 });
    if (mode === "best") return Object.assign(base, { types: ["goal", "save", "chance", "counter", "attack", "combo", "dribble", "block", "shot"], maxClips: 99, maxSeconds: 0, length: "normal", slow: true });
    return Object.assign(base, custom || {});
  }
  function selectSpike(events, o, repLens) {
    const win = (e) => SPIKE_WIN[e.type === "goal" && e.own ? "own" : e.type === "chance" ? "shot" : e.type] || null;
    let list = (events || []).filter((e) => win(e) && (o.team === "both" || e.team === o.team));
    const player = o.mode === "player";
    if (player) list = list.filter((e) => (e.players || []).includes(o.nick));
    const goals = list.filter((e) => e.type === "goal");
    const rest = list.filter((e) => e.type !== "goal").sort((a, b) => SPIKE_RANK[b.type] - SPIKE_RANK[a.type] || (b.speed || 0) - (a.speed || 0) || score(b) - score(a));
    const pick = goals.concat(rest.slice(0, player ? 60 : 14));
    const cl = [];
    pick.sort((a, b) => a.replay - b.replay || a.ms - b.ms).forEach((e) => {
      const [a, b] = win(e);
      const c = { replay: e.replay, t0: Math.max(0, e.ms - a * 1e3), t1: e.ms + b * 1e3, events: [e] };
      const last = cl[cl.length - 1];
      if (last && last.replay === c.replay && c.t0 <= last.t1 + 500) {
        last.t1 = Math.max(last.t1, c.t1);
        last.events.push(e);
      } else cl.push(c);
    });
    cl.forEach((c) => {
      const L = repLens && repLens[c.replay];
      if (L) c.t1 = Math.min(c.t1, L - 500);
      c.main = c.events.slice().sort((a, b) => (b.type === "goal") - (a.type === "goal") || (SPIKE_RANK[b.type] || 0) - (SPIKE_RANK[a.type] || 0) || score(b) - score(a))[0];
      c.type = c.main.type;
      c.label = c.main.label + (c.events.length > 1 ? " \xB7 " + c.events.length + " jugadas" : "");
      c.seconds = (c.t1 - c.t0) / 1e3;
      c.score = Math.max(...c.events.map(score));
      c.goals = c.events.filter((e) => e.type === "goal").map((e) => e.ms);
      c.slowGoals = o.slow ? c.goals.slice(0, 3) : [];
      c.id = "c" + c.replay + "-" + Math.round(c.t0);
      c.selected = true;
    });
    return cl.filter((c) => c.seconds >= 2);
  }
  function selectClips(events, opts, repLens) {
    const o = Object.assign({}, DEFAULTS, opts || {});
    if (o.mode === "spike" || o.mode === "player") return selectSpike(events, o, repLens);
    const want = new Set(o.types);
    let list = (events || []).filter((e) => want.has(e.type) && (o.team === "both" || e.team === o.team || (e.players || []).includes(o.nick)));
    if (o.mode === "goals") list = list.filter((e) => e.type === "goal");
    const win = (e) => {
      const d = DEFAULT_WIN[e.type] || [4, 3];
      return [o.pre != null ? o.pre : d[0], o.post != null ? o.post : d[1]];
    };
    const mk = (e, kk) => {
      const [a0, b0] = win(e).map((v) => v * (kk || 1));
      const a = a0 + (o.loose ? LOOSE[0] : 0), b = b0 + (o.loose ? LOOSE[1] : 0);
      const start = e.f0 != null ? Math.min(e.ms - a * 1e3, e.f0 * 1e3 / 60 - 1500) : e.ms - a * 1e3;
      let t1 = e.ms + b * 1e3;
      if (e.fEnd != null) t1 = Math.max(t1, Math.min(e.fEnd * 1e3 / 60, e.ms + (b + MAX_EXT) * 1e3));
      return { replay: e.replay, t0: Math.max(0, Math.max(start, e.ms - (a + 5) * 1e3)), t1: t1 + TAIL * 1e3, events: [e] };
    };
    const slowOn = !!o.slow;
    const noSlow = /* @__PURE__ */ new Set();
    const goals = list.filter((e) => e.type === "goal");
    const rest = list.filter((e) => e.type !== "goal").sort((a, b) => score(b) - score(a));
    const kept = [];
    rest.forEach((e) => {
      if (!kept.some((k2) => k2.replay === e.replay && k2.type === e.type && Math.abs(k2.ms - e.ms) < 1500)) kept.push(e);
    });
    let k = 1;
    const build = (arr) => {
      const cl = [];
      arr.slice().sort((a, b) => a.replay - b.replay || a.ms - b.ms).forEach((e) => {
        const c = mk(e, k);
        const last = cl[cl.length - 1];
        if (last && last.replay === c.replay && c.t0 <= last.t1 + o.gap * 1e3) {
          last.t1 = Math.max(last.t1, c.t1);
          last.t0 = Math.min(last.t0, c.t0);
          last.events.push(e);
        } else cl.push(c);
      });
      cl.forEach((c) => {
        const L = repLens && repLens[c.replay];
        if (L) c.t1 = Math.min(c.t1, L - 500);
        c.t0 = Math.max(0, c.t0);
        c.main = c.events.slice().sort((a, b) => score(b) - score(a))[0];
        c.type = c.main.type;
        c.label = c.main.label + (c.events.length > 1 ? " \xB7 " + c.events.length + " jugadas" : "");
        c.seconds = (c.t1 - c.t0) / 1e3;
        c.score = Math.max(...c.events.map(score));
        c.goals = c.events.filter((e) => e.type === "goal").map((e) => e.ms);
        c.slowGoals = slowOn ? c.goals.filter((ms) => !noSlow.has(ms)).slice(0, 3) : [];
        c.id = "c" + c.replay + "-" + Math.round(c.t0);
        c.selected = true;
      });
      return cl.filter((c) => c.seconds >= 2);
    };
    let clips;
    if (o.mode === "best") {
      const budget = o.budget != null ? o.budget : budgetFor(o.length, o.matchSec);
      clips = build(goals);
      if (totalCost(clips) > budget) {
        goals.slice().sort((a, b) => score(a) - score(b)).forEach((g) => {
          if (totalCost(clips) > budget) {
            noSlow.add(g.ms);
            clips = build(goals);
          }
        });
        while (totalCost(clips) > budget && k > 0.6) {
          k = Math.round((k - 0.1) * 10) / 10;
          clips = build(goals);
        }
      }
      const pool = kept.slice();
      const picked = [];
      const cnt = {}, tm = { R: 0, B: 0 };
      while (pool.length) {
        let bi = 0, bs = -1e9;
        pool.forEach((e2, i) => {
          const other = e2.team === "R" ? "B" : "R";
          const sc = score(e2) - 2.5 * (cnt[e2.type] || 0) - 5 * Math.max(0, (tm[e2.team] || 0) - (tm[other] || 0));
          if (sc > bs) {
            bs = sc;
            bi = i;
          }
        });
        const e = pool.splice(bi, 1)[0];
        const trial = build(goals.concat(picked, [e]));
        if (totalCost(trial) <= budget) {
          picked.push(e);
          cnt[e.type] = (cnt[e.type] || 0) + 1;
          tm[e.team] = (tm[e.team] || 0) + 1;
          clips = trial;
        }
      }
      clips.budget = budget;
    } else {
      const cap = Math.max(0, o.maxClips - goals.length);
      clips = build(goals.concat(kept.slice(0, cap)));
      if (o.maxSeconds > 0) {
        while (clips.reduce((s, c) => s + c.seconds, 0) > o.maxSeconds) {
          const drop = clips.filter((c) => c.type !== "goal").sort((a, b) => a.score - b.score)[0];
          if (!drop) break;
          clips = clips.filter((c) => c !== drop);
        }
      }
    }
    return clips;
  }

  // ../../src/scouting/mp4mux.js
  var enc = new TextEncoder();
  var u32 = (n) => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255];
  var u16 = (n) => [n >>> 8 & 255, n & 255];
  var cat = (...a) => {
    let n = 0;
    a.forEach((x) => {
      n += x.length;
    });
    const o = new Uint8Array(n);
    let p = 0;
    a.forEach((x) => {
      o.set(x, p);
      p += x.length;
    });
    return o;
  };
  var box = (type, ...payload) => {
    const body = cat(...payload.map((x) => x instanceof Uint8Array ? x : Uint8Array.from(x)));
    return cat(Uint8Array.from(u32(8 + body.length)), enc.encode(type), body);
  };
  var fullbox = (type, ver, flags, ...payload) => box(type, [ver, flags >> 16 & 255, flags >> 8 & 255, flags & 255], ...payload);
  function muxMp4({ width, height, fps, samples, avcC, audio }) {
    const TS = fps * 1e3, DUR = 1e3, N = samples.length, dur = N * DUR;
    const mat = [...u32(65536), ...u32(0), ...u32(0), ...u32(0), ...u32(65536), ...u32(0), ...u32(0), ...u32(0), ...u32(1073741824)];
    const ftyp = box("ftyp", enc.encode("isom"), u32(512), enc.encode("isomiso2avc1mp41"));
    const mvhd = fullbox("mvhd", 0, 0, u32(0), u32(0), u32(TS), u32(dur), u32(65536), u16(256), [0, 0], u32(0), u32(0), mat, new Uint8Array(24), u32(audio ? 3 : 2));
    const tkhd = (id, d, vol, w, h) => fullbox("tkhd", 0, 3, u32(0), u32(0), u32(id), u32(0), u32(d), u32(0), u32(0), u16(0), u16(0), u16(vol), u16(0), mat, u32(w << 16), u32(h << 16));
    const mdhd = (ts, d) => fullbox("mdhd", 0, 0, u32(0), u32(0), u32(ts), u32(d), u16(21956), u16(0));
    const hdlr = (t, n) => fullbox("hdlr", 0, 0, u32(0), enc.encode(t), u32(0), u32(0), u32(0), enc.encode(n + "\0"));
    const dinf = box("dinf", fullbox("dref", 0, 0, u32(1), fullbox("url ", 0, 1)));
    const vmhd = fullbox("vmhd", 0, 1, u16(0), u16(0), u16(0), u16(0));
    const avc1 = box("avc1", new Uint8Array(6), u16(1), new Uint8Array(16), u16(width), u16(height), u32(4718592), u32(4718592), u32(0), u16(1), new Uint8Array(32), u16(24), u16(65535), box("avcC", avcC));
    const keys = [];
    samples.forEach((s2, i) => {
      if (s2.key) keys.push(i + 1);
    });
    const vstbl = (off2) => box("stbl", fullbox("stsd", 0, 0, u32(1), avc1), fullbox("stts", 0, 0, u32(1), u32(N), u32(DUR)), fullbox("stss", 0, 0, u32(keys.length), ...keys.map((k) => u32(k))), fullbox("stsc", 0, 0, u32(1), u32(1), u32(N), u32(1)), fullbox("stsz", 0, 0, u32(0), u32(N), ...samples.map((s2) => u32(s2.data.length))), fullbox("stco", 0, 0, u32(1), u32(off2)));
    const vtrak = (off2) => box("trak", tkhd(1, dur, 0, width, height), box("mdia", mdhd(TS, dur), hdlr("vide", "Video"), box("minf", vmhd, dinf, vstbl(off2))));
    let atrak = () => new Uint8Array(0), aBytes = 0;
    if (audio && audio.samples.length) {
      const A = audio.samples, AN = A.length;
      let adur = 0;
      A.forEach((x) => {
        adur += x.dur;
      });
      aBytes = A.reduce((n, x) => n + x.data.length, 0);
      const sr = audio.sampleRate, ch = audio.channels;
      const des = (tag, body) => cat([tag, body.length], body);
      const esds = fullbox("esds", 0, 0, des(3, cat(u16(2), [0], des(4, cat([64, 21], [0, 0, 0], u32(0), u32(0), des(5, audio.asc || new Uint8Array(0)))), des(6, Uint8Array.from([2])))));
      const dOps = box("dOps", [0], [ch], u16(312), u32(sr), u16(0), [0]);
      const ent = audio.codec === "opus" ? box("Opus", new Uint8Array(6), u16(1), new Uint8Array(8), u16(ch), u16(16), u16(0), u16(0), u32(sr << 16), dOps) : box("mp4a", new Uint8Array(6), u16(1), new Uint8Array(8), u16(ch), u16(16), u16(0), u16(0), u32(sr << 16), esds);
      const runs = [];
      A.forEach((x) => {
        const l = runs[runs.length - 1];
        if (l && l[1] === x.dur) l[0]++;
        else runs.push([1, x.dur]);
      });
      const adurMovie = Math.round(adur / sr * TS);
      atrak = (off2) => box("trak", tkhd(2, adurMovie, 256, 0, 0), box("mdia", mdhd(sr, adur), hdlr("soun", "Sound"), box("minf", fullbox("smhd", 0, 0, u16(0), u16(0)), dinf, box("stbl", fullbox("stsd", 0, 0, u32(1), ent), fullbox("stts", 0, 0, u32(runs.length), ...runs.map((r) => cat(u32(r[0]), u32(r[1])))), fullbox("stsc", 0, 0, u32(1), u32(1), u32(AN), u32(1)), fullbox("stsz", 0, 0, u32(0), u32(AN), ...A.map((x) => u32(x.data.length))), fullbox("stco", 0, 0, u32(1), u32(off2))))));
    }
    const mk = (off2, offA) => box("moov", mvhd, vtrak(off2), atrak(offA));
    const moovLen = mk(0, 0).length;
    const off = ftyp.length + moovLen + 8;
    let total = 0;
    samples.forEach((s2) => {
      total += s2.data.length;
    });
    const hdr = cat(Uint8Array.from(u32(8 + total + aBytes)), enc.encode("mdat"));
    return cat(ftyp, mk(off, off + total), hdr, ...samples.map((s2) => s2.data), ...audio ? audio.samples.map((x) => x.data) : []);
  }

  // ../../src/scouting/hlfast.js
  var FPS = 30;
  var CODECS = ["avc1.42E01F", "avc1.4D401F", "avc1.64001F", "avc1.640028", "avc1.42E01E"];
  var tick = () => new Promise((r) => setTimeout(r, 0));
  async function pickCodec(W, H, bps, fps) {
    if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") return null;
    for (const codec of CODECS) {
      try {
        const cfg = { codec, width: W, height: H, bitrate: bps || 4e6, framerate: fps || FPS, avc: { format: "avc" } };
        const r = await VideoEncoder.isConfigSupported(cfg);
        if (r && r.supported) return cfg;
      } catch (e) {
      }
    }
    return null;
  }
  async function openSession(canvas, bps, fps0) {
    const W = canvas.width, H = canvas.height;
    let fps = fps0 || FPS;
    let cfg = await pickCodec(W, H, bps, fps);
    if (!cfg && fps > FPS) {
      fps = FPS;
      cfg = await pickCodec(W, H, bps, fps);
    }
    if (!cfg) return null;
    const samples = [];
    let avcC = null, failed = null, fi = 0, audio = null;
    const enc2 = new VideoEncoder({
      output: (chunk, meta) => {
        const d = new Uint8Array(chunk.byteLength);
        chunk.copyTo(d);
        if (!avcC && meta && meta.decoderConfig && meta.decoderConfig.description) avcC = new Uint8Array(meta.decoderConfig.description);
        samples.push({ data: d, key: chunk.type === "key" });
      },
      error: (e) => {
        failed = e;
      }
    });
    enc2.configure(cfg);
    return {
      async frame() {
        if (failed) throw failed;
        while (enc2.encodeQueueSize > 6) await tick();
        const vf = new VideoFrame(canvas, { timestamp: Math.round(fi * 1e6 / fps), duration: Math.round(1e6 / fps) });
        enc2.encode(vf, { keyFrame: fi % (fps * 2) === 0 });
        vf.close();
        fi++;
      },
      async finish() {
        await enc2.flush();
        enc2.close();
        if (failed) throw failed;
        if (!avcC || !samples.length) return null;
        return { bytes: muxMp4({ width: W, height: H, fps, samples, avcC, audio }), audio: !!audio, mime: "video/mp4", ext: "mp4", seconds: samples.length / fps, fps };
      },
      // Pista de sonido (PCM float por canal, 48 kHz): se codifica con WebCodecs (AAC si el dispositivo puede; si no, Opus). Devuelve el códec usado o null.
      async addAudio(pcm, sampleRate) {
        if (typeof AudioEncoder === "undefined" || typeof AudioData === "undefined" || !pcm || !pcm.length) return null;
        const ch = pcm.length;
        const base = { sampleRate, numberOfChannels: ch, bitrate: 128e3 };
        let codec = null;
        for (const c of [["mp4a.40.2", "aac"], ["opus", "opus"]]) {
          try {
            const r = await AudioEncoder.isConfigSupported(Object.assign({ codec: c[0] }, base));
            if (r && r.supported) {
              codec = c;
              break;
            }
          } catch (e) {
          }
        }
        if (!codec) return null;
        const out = [];
        let asc = null, err = null;
        let last = 0;
        const ae = new AudioEncoder({ output: (chunk, meta) => {
          const d = new Uint8Array(chunk.byteLength);
          chunk.copyTo(d);
          if (!asc && meta && meta.decoderConfig && meta.decoderConfig.description) asc = new Uint8Array(meta.decoderConfig.description);
          out.push({ data: d, ts: chunk.timestamp });
        }, error: (e) => {
          err = e;
        } });
        ae.configure(Object.assign({ codec: codec[0] }, base));
        const n = pcm[0].length;
        const BL = 4800;
        for (let i = 0; i < n; i += BL) {
          const len = Math.min(BL, n - i);
          const buf = new Float32Array(len * ch);
          for (let c = 0; c < ch; c++) buf.set(pcm[c].subarray(i, i + len), c * len);
          const ad = new AudioData({ format: "f32-planar", sampleRate, numberOfFrames: len, numberOfChannels: ch, timestamp: Math.round(i * 1e6 / sampleRate), data: buf });
          ae.encode(ad);
          ad.close();
          if (err) throw err;
        }
        await ae.flush();
        ae.close();
        if (err) throw err;
        if (!out.length) return null;
        const samplesA = out.map((o, i) => {
          const next = i + 1 < out.length ? out[i + 1].ts : Math.round(n * 1e6 / sampleRate);
          return { data: o.data, dur: Math.max(1, Math.round((next - o.ts) * sampleRate / 1e6)) };
        });
        last = samplesA.length;
        audio = { codec: codec[1], sampleRate, channels: ch, asc, samples: samplesA };
        return last ? codec[1] : null;
      },
      get fps() {
        return fps;
      },
      abort() {
        try {
          enc2.close();
        } catch (e) {
        }
      }
    };
  }

  // ../../src/scouting/eventBar.js
  var MARK = { goal: ["#C89A3D", "\u26BD", 1], save: ["#4CAF7A", "\u{1F9E4}", 0.8], block: ["#5B8DEF", "\u25A0", 0.6], chance: ["#E0803A", "\u25CF", 0.7], counter: ["#B06BD6", "\xBB", 0.6] };
  var KEY = "fenixEv";
  var timer = null;
  var lastId = null;
  var data = null;
  var loading = false;
  var STYLE = ".fx-ev{position:absolute;inset:0;pointer-events:none;z-index:2}.fx-ev canvas{position:absolute;left:0;right:0;bottom:0;width:100%;height:100%;opacity:.55;border-radius:6px}.fx-ev button{position:absolute;top:0;transform:translateX(-50%);pointer-events:auto;border:0;background:transparent;padding:0 3px;min-width:22px;height:100%;font:700 12px/1 Poppins,sans-serif;color:#fff;display:flex;align-items:flex-start;justify-content:center;cursor:pointer;text-shadow:0 1px 2px #000}.fx-ev button i{font-style:normal;display:block;border-radius:8px;padding:0 2px;line-height:14px}";
  function momentum(events, len) {
    const N = 24, R = new Array(N).fill(0), B = new Array(N).fill(0);
    events.forEach((e) => {
      const i = Math.max(0, Math.min(N - 1, Math.floor(e.ms / Math.max(1, len) * N)));
      const w = (e.importance || 2) + (e.type === "goal" ? 3 : 0);
      if (e.team === "R") R[i] += w;
      else B[i] += w;
    });
    return { R, B, max: Math.max(1, ...R, ...B) };
  }
  function draw(cv, mo) {
    const g = cv.getContext("2d");
    const W = cv.width = Math.max(200, cv.clientWidth || 300), H = cv.height = Math.max(20, cv.clientHeight || 28);
    g.clearRect(0, 0, W, H);
    const mid = H * 0.55, bw = W / mo.R.length;
    mo.R.forEach((v, i) => {
      g.fillStyle = "#E5484D";
      const h = v / mo.max * (mid - 2);
      g.fillRect(i * bw + 1, mid - h, bw - 2, h);
    });
    mo.B.forEach((v, i) => {
      g.fillStyle = "#3E8EF7";
      const h = v / mo.max * (H - mid - 2);
      g.fillRect(i * bw + 1, mid, bw - 2, h);
    });
  }
  function mount(tb, ev, len) {
    let st = document.getElementById("fx-ev-style");
    if (!st) {
      st = document.createElement("style");
      st.id = "fx-ev-style";
      st.textContent = STYLE;
      document.head.appendChild(st);
    }
    const old = tb.querySelector(".fx-ev");
    if (old) old.remove();
    if (getComputedStyle(tb).position === "static") tb.style.position = "relative";
    const box2 = document.createElement("div");
    box2.className = "fx-ev";
    box2.setAttribute("data-id", String(lastId));
    const cv = document.createElement("canvas");
    box2.appendChild(cv);
    tb.appendChild(box2);
    draw(cv, momentum(ev, len));
    ev.filter((e) => MARK[e.type]).forEach((e) => {
      const [col, ico, sz] = MARK[e.type];
      const b = document.createElement("button");
      b.type = "button";
      b.style.left = Math.max(1, Math.min(99, e.ms / len * 100)) + "%";
      const txt = (e.label || e.type) + " \xB7 " + (e.clock || clockOf(e.tick || 0)) + (e.who ? " \xB7 " + e.who : "");
      b.title = txt;
      b.setAttribute("aria-label", txt);
      b.innerHTML = '<i style="background:' + (e.team === "R" ? "#E5484D" : "#3E8EF7") + ";border:1.5px solid " + col + ";font-size:" + Math.round(8 + sz * 5) + 'px">' + ico + "</i>";
      const go = (x) => {
        x.stopPropagation();
        x.preventDefault();
        const rep = window.__fenixRep;
        if (rep) {
          rep.seek(Math.max(0, e.ms - 3e3));
          toast(txt);
        }
      };
      b.addEventListener("pointerdown", (x) => x.stopPropagation());
      b.addEventListener("mousedown", (x) => x.stopPropagation());
      b.addEventListener("click", go);
      box2.appendChild(b);
    });
  }
  async function tick2() {
    try {
      const id = window.__fenixCurrentId;
      const rep = window.__fenixRep;
      const tb = document.querySelector(".replay-controls-view .timebar");
      if (!id || !rep || !rep.len || !tb) {
        if (!tb) lastId = null;
        return;
      }
      if (tb.querySelector(".fx-ev") && lastId === id && tb.querySelector(".fx-ev").getAttribute("data-id") === String(id)) return;
      if (loading) return;
      loading = true;
      try {
        if (!data || data.id !== id) {
          const rec = await get("matches", id);
          const part = rec && rec.parts && rec.parts[rec.partIdx];
          data = part ? { id, events: detectEvents(part, analyzePart(part)).events } : { id, events: [] };
        }
        lastId = id;
        if (data.events.length) mount(tb, data.events, rep.len);
      } finally {
        loading = false;
      }
    } catch (e) {
      loading = false;
    }
  }
  function installEventBar() {
    if (timer) return;
    void KEY;
    timer = setInterval(tick2, 900);
  }
  try {
    window.__fenixEventBar = { install: installEventBar };
  } catch (e) {
  }

  // ../../src/scouting/hl/sound.js
  var SR = 48e3;
  async function mixAudio(tl, fps, sounds) {
    const A = typeof window !== "undefined" ? window.__fenixAudio : null;
    if (!A || typeof OfflineAudioContext === "undefined") return null;
    const kick = A.bp, goal = A.Io, crowd = A.ho;
    if (!kick && !goal && !crowd) return null;
    const nF = tl.reduce((n, s) => Math.max(n, s.f1 + 1), 0);
    const dur = nF / fps;
    if (!(dur > 0.5)) return null;
    const ctx = new OfflineAudioContext(2, Math.ceil(dur * SR), SR);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.knee.value = 6;
    comp.ratio.value = 12;
    comp.attack.value = 3e-3;
    comp.release.value = 0.12;
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(comp);
    comp.connect(ctx.destination);
    const vt = (seg, ms) => {
      const t = seg.t;
      if (!t.length || ms < t[0] - 40 || ms > t[t.length - 1] + 40) return null;
      let lo = 0, hi = t.length - 1;
      while (lo < hi) {
        const m = lo + hi >> 1;
        if (t[m] < ms) lo = m + 1;
        else hi = m;
      }
      return (seg.f0 + lo) / fps;
    };
    const play = (buf, at, g) => {
      if (!buf || at == null) return;
      const s = ctx.createBufferSource();
      s.buffer = buf;
      const gn = ctx.createGain();
      gn.gain.value = g;
      s.connect(gn);
      gn.connect(master);
      s.start(Math.max(0, at));
    };
    const cg = ctx.createGain();
    cg.gain.value = 0;
    cg.connect(master);
    const cr = { next: 0 };
    if (crowd) {
      const s = ctx.createBufferSource();
      s.buffer = crowd;
      s.loop = true;
      s.connect(cg);
      s.start(0);
    }
    const BASE = 0.32;
    tl.forEach((seg) => {
      const a = seg.f0 / fps, b = (seg.f1 + 1) / fps;
      master.gain.setValueAtTime(0, Math.max(0, a - 1e-3));
      master.gain.linearRampToValueAtTime(1, a + 0.1);
      master.gain.setValueAtTime(1, Math.max(a + 0.1, b - 0.3));
      master.gain.linearRampToValueAtTime(0, b);
      cg.gain.setValueAtTime(BASE, a);
      (sounds.kicks || []).forEach((ms) => {
        const at = vt(seg, ms);
        if (at != null) play(kick, at, 0.9);
      });
      (sounds.shots || []).forEach((ms) => {
        const at = vt(seg, ms);
        if (at != null) {
          cg.gain.setValueAtTime(BASE, Math.max(a, at - 0.4));
          cg.gain.linearRampToValueAtTime(0.12, at);
          cg.gain.linearRampToValueAtTime(BASE, Math.min(b, at + 1.5));
        }
      });
      (sounds.goals || []).forEach((ms) => {
        const at = vt(seg, ms);
        if (at != null) {
          play(goal, at, 1);
          cg.gain.setValueAtTime(BASE, Math.max(a, at - 0.2));
          cg.gain.linearRampToValueAtTime(1, at + 0.4);
          cg.gain.setValueAtTime(1, at + 2.4);
          cg.gain.linearRampToValueAtTime(BASE, Math.min(b, at + 4));
        }
      });
    });
    void cr;
    const r = await ctx.startRendering();
    return { pcm: [r.getChannelData(0), r.getChannelData(Math.min(1, r.numberOfChannels - 1))], sampleRate: SR };
  }

  // ../../src/scouting/hlRunner.js
  var QUALITY = { sd: { w: 854, h: 480, bps: 4e6, name: "SD 480p" }, hd: { w: 1280, h: 720, bps: 8e6, name: "HD 720p" }, fhd: { w: 1920, h: 1080, bps: 14e6, name: "Full HD 1080p" } };
  var sigNow = () => {
    try {
      return window.__fenixSig ? window.__fenixSig() : null;
    } catch (e) {
      return null;
    }
  };
  var END_GUARD = 120;
  var wait = (ms) => new Promise((r) => setTimeout(r, ms));
  var busy = false;
  var timer2 = null;
  var stamp = () => {
    const d = /* @__PURE__ */ new Date();
    const p = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes());
  };
  var emit = (st) => {
    try {
      window.__fenixHLState = st;
      window.dispatchEvent(new CustomEvent("fenix-hl-state", { detail: st }));
    } catch (e) {
    }
  };
  function recorderSupport() {
    const ok = (m) => {
      try {
        return typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m);
      } catch (e) {
        return false;
      }
    };
    return { can: typeof MediaRecorder !== "undefined" && !!HTMLCanvasElement.prototype.captureStream, mp4: ok("video/mp4;codecs=avc1") || ok("video/mp4") || typeof VideoEncoder !== "undefined", webm: ok("video/webm;codecs=vp9") || ok("video/webm;codecs=vp8") || ok("video/webm") };
  }
  function pickMime(container) {
    const ok = (m) => {
      try {
        return MediaRecorder.isTypeSupported(m);
      } catch (e) {
        return false;
      }
    };
    const mp4 = ["video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1", "video/mp4"].find(ok);
    const webm = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(ok);
    if (container === "mp4") return { mime: mp4 || webm || "", fallback: !mp4 };
    return { mime: webm || mp4 || "", fallback: false };
  }
  function overlay(full) {
    const el = document.createElement("div");
    el.setAttribute("data-hl", full ? "cover" : "bar");
    el.style.cssText = full ? "position:fixed;inset:0;z-index:99999;background:#0e0e0e;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:24px;text-align:center;font:600 14px Poppins,sans-serif" : "position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:99999;width:min(92vw,420px);padding:10px 12px;border-radius:12px;background:rgba(17,17,17,.94);border:1px solid #C89A3D;color:#fff;font:600 13px Poppins,sans-serif";
    const ttl = document.createElement("div");
    if (full) {
      ttl.textContent = "Generando tu video de highlights";
      ttl.style.cssText = "font:800 20px Poppins,sans-serif;color:#C89A3D";
      el.appendChild(ttl);
    }
    const txt = document.createElement("div");
    const bar = document.createElement("div");
    bar.style.cssText = "height:6px;border-radius:3px;background:rgba(255,255,255,.18);margin:8px 0;overflow:hidden" + (full ? ";width:min(80vw,360px)" : "");
    const fill = document.createElement("div");
    fill.style.cssText = "height:100%;width:0;background:#C89A3D;transition:width .3s";
    bar.appendChild(fill);
    const b = document.createElement("button");
    b.textContent = "Cancelar";
    b.style.cssText = "border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;border-radius:8px;padding:6px 10px;font:inherit";
    el.appendChild(txt);
    el.appendChild(bar);
    el.appendChild(b);
    document.body.appendChild(el);
    return { set: (t, p) => {
      el.style.visibility = "";
      txt.textContent = t;
      if (p != null) fill.style.width = Math.round(p * 100) + "%";
    }, onCancel: (f) => {
      b.onclick = f;
    }, remove: () => el.remove(), hide: () => {
      el.style.visibility = "hidden";
    } };
  }
  function leaveReplay(job) {
    if (!job || !job.leave) return;
    try {
      window.__fenixLeaveOk = true;
      const lb = document.getElementById("button_leave");
      if (lb) lb.click();
    } catch (e) {
    }
  }
  function closeCover() {
    const u = window.__fenixHLUi;
    window.__fenixHLUi = null;
    if (u) setTimeout(() => u.remove(), 500);
  }
  function resultModal({ url, info, error }) {
    return new Promise((res) => {
      const el = document.createElement("div");
      el.setAttribute("data-hl", "result");
      el.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.88);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:14px;color:#fff;font:600 14px Poppins,sans-serif;text-align:center";
      const t = document.createElement("div");
      t.textContent = error ? "No se pudo generar el video" : "Tu video de highlights est\xE1 listo";
      t.style.cssText = "font-size:18px;font-weight:800";
      el.appendChild(t);
      const d = document.createElement("div");
      d.textContent = error || info;
      d.style.cssText = "max-width:440px;font-weight:500;color:#ddd;line-height:1.4";
      el.appendChild(d);
      if (url) {
        const v = document.createElement("video");
        v.src = url;
        v.controls = true;
        v.playsInline = true;
        v.style.cssText = "max-width:96vw;max-height:56vh;border-radius:10px;background:#000";
        el.appendChild(v);
      }
      const row = document.createElement("div");
      row.style.cssText = "display:flex;gap:10px";
      const mkb = (label, val, gold) => {
        const b = document.createElement("button");
        b.textContent = label;
        b.style.cssText = "border-radius:10px;padding:10px 16px;font:700 14px Poppins,sans-serif;border:1px solid " + (gold ? "#C89A3D" : "rgba(255,255,255,.35)") + ";background:" + (gold ? "#C89A3D" : "transparent") + ";color:" + (gold ? "#111" : "#fff");
        b.onclick = () => {
          el.remove();
          res(val);
        };
        row.appendChild(b);
      };
      if (error) mkb("Cerrar", false, true);
      else {
        mkb("Descartar", false, false);
        mkb("Guardar video", true, true);
      }
      el.appendChild(row);
      document.body.appendChild(el);
    });
  }
  function scoreAt(job, c, now) {
    const gs = job.goals || [];
    let r = job.base ? job.base[0] : 0, b = job.base ? job.base[1] : 0;
    gs.forEach((g) => {
      if (g.ms <= now) {
        if (g.team === "R") r++;
        else b++;
      }
    });
    const m = c && c.main;
    const clock = m && m.tick != null && m.ms != null ? clockOf(Math.max(0, m.tick + (now - m.ms) * 60 / 1e3)) : m && m.clock || "";
    return { r, b, clock };
  }
  var bgc = null;
  function paint(g, W, H, canvas, seg, job, L, fade, now) {
    const u = W / 1280, vert = L.vert;
    const cur = seg && seg.c;
    const slow = !!(seg && seg.slow);
    g.fillStyle = "#000";
    g.fillRect(0, 0, W, H);
    const sw = canvas.width || 1, sh = canvas.height || 1;
    const kc = Math.max(W / sw, H / sh), kf = Math.min(W / sw, H / sh);
    const fr = job.opts.frame || "mid";
    const k = fr === "near" ? kc : fr === "far" ? kf : Math.min(kc, H / sh);
    const Z = k >= kc - 1e-6 ? 1 : 0;
    const dw = sw * k, dh = sh * k;
    try {
      g.imageSmoothingQuality = "high";
      if (Z < 1 && (dw < W - 1 || dh < H - 1)) {
        bgc = bgc || document.createElement("canvas");
        bgc.width = 48;
        bgc.height = Math.max(8, Math.round(48 * H / W));
        const bg = bgc.getContext("2d");
        bg.drawImage(canvas, (bgc.width - sw * kc * bgc.width / W) / 2, (bgc.height - sh * kc * bgc.width / W) / 2, sw * kc * bgc.width / W, sh * kc * bgc.width / W);
        g.drawImage(bgc, 0, 0, W, H);
        g.fillStyle = "rgba(0,0,0,.35)";
        g.fillRect(0, 0, W, H);
      }
      g.drawImage(canvas, (W - dw) / 2, (H - dh) / 2, dw, dh);
    } catch (e) {
    }
    if (cur) {
      const m = cur.main || {};
      const col = m.type === "goal" && "#C89A3D" || m.type === "save" && "#4CAF7A" || m.type === "block" && "#5B8DEF" || m.type === "chance" && "#E0803A" || m.type === "counter" && "#B06BD6" || m.type === "attack" && "#F29E4C" || m.type === "combo" && "#26A69A" || "#9aa0a6";
      const bx = vert ? 20 * u : 24 * u, by = vert ? 40 * u : 22 * u, bh = 84 * u;
      const NAMES = { goal: m.own ? "AUTOGOL" : "GOL", save: "ATAJADA", block: "BLOQUEO", shot: "REMATE", chance: "REMATE", counter: "CONTRAATAQUE", attack: "ATAQUE", combo: "PARED", dribble: "REGATE" };
      const lab = slow ? "REPETICI\xD3N" : NAMES[m.type] || "JUGADA";
      const lw = Math.min(W - 40 * u, 400 * u), lh = (m.shooter && !slow ? 96 : 74) * u, lx = 24 * u, ly = H - lh - (vert ? 150 * u : 26 * u);
      g.fillStyle = "rgba(10,10,10,.82)";
      g.fillRect(lx, ly, lw, lh);
      g.fillStyle = slow ? "#fff" : col;
      g.fillRect(lx, ly, 8 * u, lh);
      g.fillStyle = slow ? "#fff" : col;
      g.font = "800 " + 26 * u + "px Poppins, Arial, sans-serif";
      g.fillText(lab, lx + 22 * u, ly + 32 * u);
      g.fillStyle = "#fff";
      g.font = "700 " + 22 * u + "px Poppins, Arial, sans-serif";
      g.fillText(String(m.who || "").slice(0, 22), lx + 22 * u, ly + 60 * u);
      if (m.shooter && !slow) {
        g.fillStyle = "#ccc";
        g.font = "600 " + 17 * u + "px Poppins, Arial, sans-serif";
        g.fillText(("Tiro de " + m.shooter).slice(0, 30), lx + 22 * u, ly + 84 * u);
      }
      const gg = (job.goals || []).find((q) => now - q.ms >= 700 && now - q.ms <= 3300 && !slow && cur.t1 - now > 500);
      if (gg) {
        const sc2 = scoreAt(job, cur, gg.ms + 1);
        const nm2 = job.names || {};
        const cw = Math.min(W - 40 * u, 520 * u), ch = 118 * u, cx = (W - cw) / 2, cy = vert ? H * 0.2 : H * 0.62;
        g.fillStyle = "rgba(10,10,10,.88)";
        g.fillRect(cx, cy, cw, ch);
        g.fillStyle = "#C89A3D";
        g.fillRect(cx, cy, cw, 6 * u);
        g.textAlign = "center";
        g.fillStyle = "#C89A3D";
        g.font = "800 " + 24 * u + "px Poppins, Arial, sans-serif";
        g.fillText((gg.own ? "AUTOGOL \xB7 " : "GOL \xB7 ") + String(gg.who || "").slice(0, 20) + (gg.clock ? "  " + gg.clock : ""), W / 2, cy + 40 * u);
        g.fillStyle = "#ddd";
        g.font = "600 " + 18 * u + "px Poppins, Arial, sans-serif";
        g.fillText(gg.assist ? "Asistencia: " + String(gg.assist).slice(0, 22) : "Sin asistencia", W / 2, cy + 68 * u);
        g.fillStyle = "#fff";
        g.font = "800 " + 24 * u + "px Poppins, Arial, sans-serif";
        g.fillText(String(nm2.R || "Rojo").slice(0, 10) + "  " + sc2.r + " \u2013 " + sc2.b + "  " + String(nm2.B || "Azul").slice(0, 10), W / 2, cy + 100 * u);
        g.textAlign = "left";
      }
      const sc = scoreAt(job, cur, now);
      const nm = job.names || {};
      const sbw = 330 * u, sbh = 46 * u;
      const sbx = vert ? (W - sbw) / 2 : W - sbw - 24 * u, sby = vert ? by + bh + 12 * u : 22 * u;
      g.fillStyle = "rgba(10,10,10,.8)";
      g.fillRect(sbx, sby, sbw, sbh);
      g.fillStyle = "#E5484D";
      g.fillRect(sbx, sby, 6 * u, sbh);
      g.fillStyle = "#3E8EF7";
      g.fillRect(sbx + sbw - 6 * u, sby, 6 * u, sbh);
      g.fillStyle = "#fff";
      g.textAlign = "center";
      g.font = "800 " + 22 * u + "px Poppins, Arial, sans-serif";
      g.fillText(String(nm.R || "Rojo").slice(0, 9) + "  " + sc.r + " \u2013 " + sc.b + "  " + String(nm.B || "Azul").slice(0, 9), sbx + sbw / 2, sby + 22 * u);
      g.font = "600 " + 15 * u + "px Poppins, Arial, sans-serif";
      g.fillStyle = "#ccc";
      g.fillText(sc.clock, sbx + sbw / 2, sby + 40 * u);
      g.textAlign = "left";
    }
    g.save();
    g.globalAlpha = 0.45;
    g.fillStyle = "#fff";
    g.textAlign = "right";
    g.font = "800 " + 22 * u + "px Poppins, Arial, sans-serif";
    g.fillText("OS F\xCANIX", W - 22 * u, H - 22 * u);
    g.restore();
    if (fade < 1) {
      g.fillStyle = "rgba(0,0,0," + (1 - Math.max(0, fade)) + ")";
      g.fillRect(0, 0, W, H);
    }
  }
  function layout(job, W, H) {
    const vert = job.opts.fmt === "v";
    return { vert, gy: 0, gh: H };
  }
  var SLOW = 0.5;
  var SLOW_PRE = 3200;
  var SLOW_POST = 1300;
  function segsOf(item, job) {
    let clips = item.clips.slice();
    if (job.opts.order === "tv") {
      const isG = (c) => c.type === "goal";
      clips = clips.filter((c) => !isG(c)).sort((a, b) => (a.score || 0) - (b.score || 0)).concat(clips.filter(isG));
    }
    const out = [];
    clips.forEach((c) => {
      out.push({ c, t0: c.t0, t1: c.t1, slow: false });
      if (job.opts.slow && c.type === "goal") (c.slowGoals || c.goals || []).slice(0, 3).forEach((ms) => out.push({ c, t0: Math.max(0, ms - SLOW_PRE), t1: ms + SLOW_POST, slow: true }));
    });
    return out;
  }
  function directorOn(job) {
    if (!job.opts || job.opts.camera !== "director" || typeof window.__fenixDirector !== "function") return () => {
    };
    const prev = window.__fenixFollow ? window.__fenixFollow.id : 0;
    try {
      window.__fenixDirector("cine");
    } catch (e) {
      return () => {
      };
    }
    return () => {
      try {
        window.__fenixDirector(prev === "cine" ? 0 : prev);
      } catch (e) {
      }
    };
  }
  async function runFast(job, item, ui, prog) {
    const rep = window.__fenixRep;
    const frame = window.__fenixFrame;
    const host = document.querySelector(".fenix-fit");
    const canvas = host && host.parentElement && host.parentElement.querySelector("canvas");
    if (!rep || !frame || !canvas || typeof VideoEncoder === "undefined") return null;
    const q = QUALITY[job.opts.quality] || QUALITY.hd;
    const vert = job.opts.fmt === "v";
    const W = vert ? q.h : q.w, H = vert ? q.w : q.h;
    const out = document.createElement("canvas");
    out.width = W;
    out.height = H;
    const g = out.getContext("2d");
    const L = layout(job, W, H);
    const want = job.opts.fps === 60 ? 60 : 30;
    const ses = await openSession(out, q.bps * (want === 60 ? 1.5 : 1), want);
    if (!ses) return null;
    const fps = ses.fps;
    const me = rep.me;
    const speed0 = me.pl;
    me.pl = 0;
    let cancelled = false;
    ui.onCancel(() => {
      cancelled = true;
    });
    const tick3 = () => new Promise((r) => setTimeout(r, 0));
    const report = [];
    window.__fenixHLReport = report;
    let frames = 0;
    const segs = segsOf(item, job);
    job.goals = item.goals;
    job.base = item.base;
    const tl = [];
    let prevSnap = null;
    const camOff = directorOn(job);
    try {
      for (let i = 0; i < segs.length && !cancelled; i++) {
        const sg = segs[i], c = sg.c;
        const tseg = { f0: frames, f1: frames - 1, t: [] };
        const t0 = Math.max(0, sg.t0), t1 = Math.min(rep.len - END_GUARD, sg.t1);
        const ent = sg.slow ? { note: "" } : { id: c.id, want: [Math.round(t0), Math.round(t1)], got: null, ok: false, note: "" };
        if (!sg.slow) report.push(ent);
        if (t1 <= t0) {
          ent.note = "fuera de la repetici\xF3n";
          continue;
        }
        const lab = sg.slow ? "repetici\xF3n lenta" : c.label;
        ui.set("Clip " + (i + 1) + " de " + segs.length + " \xB7 " + lab + " \xB7 buscando el momento\u2026", prog(i / segs.length));
        emit({ phase: "seek", i, n: segs.length });
        rep.seek(t0);
        let guard = 0;
        while (!cancelled && guard < 1500 && (me.Fd >= 0 || rep.t < t0 - 40 || rep.t > t0 + 800)) {
          await wait(60);
          guard++;
          if (me.Fd < 0 && (rep.t < t0 - 40 || rep.t > t0 + 800) && guard % 8 === 0) rep.seek(t0);
        }
        if (cancelled) break;
        if (rep.t < t0 - 200 || rep.t > t0 + 1500) {
          ent.note = "no se pudo llegar al inicio (en " + Math.round(rep.t) + " ms)";
          continue;
        }
        const s0 = rep.t;
        const step = 1e3 / fps * (sg.slow ? SLOW : 1);
        const nMax = Math.ceil((t1 - s0) / step) * 2 + 60;
        let stall = 0, last = rep.t;
        ui.set("Clip " + (i + 1) + " de " + segs.length + " \xB7 " + lab + " \xB7 procesando", prog((i + 0.5) / segs.length));
        emit({ phase: "rec", i, n: segs.length });
        let lastSig = sigNow(), frozen = 0;
        const FREEZE = Math.round(fps * 0.4);
        for (let f = 0; f < nMax && !cancelled && rep.t < t1 - 2; f++) {
          frame(step);
          stall = rep.t - last < step * 0.25 ? stall + 1 : 0;
          last = rep.t;
          if (stall > 45) break;
          {
            const sx = sigNow();
            frozen = sx != null && sx === lastSig ? frozen + 1 : 0;
            lastSig = sx;
          }
          if (frozen > FREEZE) {
            let n = 0;
            while (rep.t < t1 - 2 && n < 6e3 && !cancelled) {
              frame(150);
              n++;
              const sx = sigNow();
              if (sx !== lastSig) {
                lastSig = sx;
                break;
              }
              if (n % 15 === 0) await tick3();
            }
            frozen = 0;
            last = rep.t;
            stall = 0;
            continue;
          }
          {
            const first = i === 0, lastSeg = i === segs.length - 1;
            const fv = Math.min(first ? Math.min(1, f / (fps * 0.5)) : 1, lastSeg ? Math.max(0, Math.min(1, (t1 - rep.t) / 500)) : 1);
            paint(g, W, H, canvas, sg, job, L, fv, rep.t);
            if (prevSnap && f < fps * 0.35) {
              const p = f / (fps * 0.35), z = 1 + 0.05 * p;
              g.save();
              g.globalAlpha = 1 - p;
              g.translate(W / 2, H / 2);
              g.scale(z, z);
              g.drawImage(prevSnap, -W / 2, -H / 2, W, H);
              g.restore();
            }
          }
          await ses.frame();
          tseg.t.push(rep.t);
          frames++;
          if (f % (fps / 2.5) < 1) await tick3();
          if (rep.t >= rep.len - 50) break;
        }
        ent.got = [Math.round(s0), Math.round(rep.t)];
        ent.ok = rep.t >= t1 - 150;
        if (!ent.ok) ent.note = "termin\xF3 antes de tiempo (en " + Math.round(rep.t) + " ms)";
        if (tseg.t.length) {
          tseg.f1 = tseg.f0 + tseg.t.length - 1;
          tl.push(tseg);
          prevSnap = prevSnap || document.createElement("canvas");
          prevSnap.width = W;
          prevSnap.height = H;
          prevSnap.getContext("2d").drawImage(out, 0, 0);
        }
      }
    } catch (e) {
      ses.abort();
      me.pl = speed0;
      camOff();
      throw e;
    }
    me.pl = speed0;
    camOff();
    if (cancelled) {
      ses.abort();
      return false;
    }
    let soundInfo = "sin sonido";
    if (job.opts.sound !== false) {
      try {
        ui.set("Mezclando el sonido\u2026", 0.97);
        const mix = await mixAudio(tl, fps, item.sounds || {});
        if (mix) {
          const codec = await ses.addAudio(mix.pcm, mix.sampleRate);
          if (codec) soundInfo = "con sonido (" + codec.toUpperCase() + ")";
        }
      } catch (e) {
        soundInfo = "sin sonido (" + String(e && e.message || e).slice(0, 60) + ")";
      }
    }
    const res = await ses.finish();
    const okN = report.filter((r) => r.ok).length;
    if (!res || res.bytes.length < 2e4 || !okN) throw new Error("El video sali\xF3 vac\xEDo. " + (report.map((r) => r.note).filter(Boolean)[0] || "Int\xE9ntalo de nuevo."));
    return { blob: new Blob([res.bytes], { type: "video/mp4" }), type: "video/mp4", ext: "mp4", seconds: frames / fps, ok: okN, total: report.length, fallback: false, q, vert, report, fast: true, soundInfo };
  }
  async function runOne(job, item, ui, prog) {
    if (job.opts.container === "mp4") {
      const r = await runFast(job, item, ui, prog);
      if (r === false) return null;
      if (r) return r;
    }
    const rep = window.__fenixRep;
    const host = document.querySelector(".fenix-fit");
    const canvas = host && host.parentElement && host.parentElement.querySelector("canvas");
    if (!rep || !canvas) throw new Error("La repetici\xF3n no est\xE1 lista en pantalla.");
    const sup = recorderSupport();
    if (!sup.can) throw new Error("Este dispositivo no permite grabar video desde la app (MediaRecorder no disponible).");
    const q = QUALITY[job.opts.quality] || QUALITY.hd;
    const vert = job.opts.fmt === "v";
    const W = vert ? q.h : q.w, H = vert ? q.w : q.h;
    const pm = pickMime(job.opts.container);
    if (!pm.mime) throw new Error("El dispositivo no soporta ning\xFAn formato de grabaci\xF3n.");
    const out = document.createElement("canvas");
    out.width = W;
    out.height = H;
    const g = out.getContext("2d");
    const L = layout(job, W, H);
    let cur = null, raf = 0, drawing = true, fade = 1;
    const draw2 = () => {
      if (!drawing) return;
      const fo = cur ? Math.min(1, Math.max(0, (cur.t1 - rep.t) / (450 * (cur.slow ? 2 : 1)))) : 1;
      paint(g, W, H, canvas, cur, job, L, Math.min(fade, fo), rep.t);
      raf = requestAnimationFrame(draw2);
    };
    draw2();
    const rec = new MediaRecorder(out.captureStream(30), { videoBitsPerSecond: q.bps, mimeType: pm.mime });
    const chunks = [];
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size) chunks.push(e.data);
    };
    const stopped = new Promise((res) => {
      rec.onstop = res;
    });
    const me = rep.me;
    const speed0 = me.pl;
    me.pl = 1;
    let cancelled = false;
    ui.onCancel(() => {
      cancelled = true;
    });
    let lock = null;
    try {
      if (navigator.wakeLock) lock = await navigator.wakeLock.request("screen");
    } catch (e) {
      lock = null;
    }
    const away = async () => {
      if (!document.hidden) return 0;
      const a0 = performance.now();
      ui.set("Vuelve a la app para seguir grabando\u2026");
      while (document.hidden && !cancelled) await wait(300);
      try {
        if (navigator.wakeLock && !lock) lock = await navigator.wakeLock.request("screen");
      } catch (e) {
      }
      return performance.now() - a0;
    };
    const report = [];
    window.__fenixHLReport = report;
    let recMs = 0;
    const segs = segsOf(item, job);
    job.goals = item.goals;
    job.base = item.base;
    rec.start();
    rec.pause();
    try {
      for (let i = 0; i < segs.length && !cancelled; i++) {
        const sg = segs[i], c = sg.c;
        cur = sg;
        const t0 = Math.max(0, sg.t0), t1 = Math.min(rep.len - END_GUARD, sg.t1);
        const base = i / segs.length;
        sg.t1 = t1;
        const ent = sg.slow ? { note: "" } : { id: c.id, want: [Math.round(t0), Math.round(t1)], got: null, ok: false, note: "" };
        if (!sg.slow) report.push(ent);
        const lab = sg.slow ? "repetici\xF3n lenta" : c.label;
        ui.set("Clip " + (i + 1) + " de " + segs.length + " \xB7 " + lab + " \xB7 buscando el momento\u2026", prog(base));
        emit({ phase: "seek", i, n: segs.length });
        if (t1 <= t0) {
          ent.note = "fuera de la repetici\xF3n";
          continue;
        }
        await away();
        fade = 0;
        me.pl = 1;
        rep.seek(t0);
        let guard = 0;
        while (!cancelled && guard < 1500 && (me.Fd >= 0 || rep.t < t0 - 40 || rep.t > t0 + 800)) {
          await wait(60);
          guard++;
          if (me.Fd < 0 && (rep.t < t0 - 40 || rep.t > t0 + 800) && guard % 8 === 0) rep.seek(t0);
        }
        if (cancelled) break;
        if (rep.t < t0 - 200 || rep.t > t0 + 1500) {
          ent.note = "no se pudo llegar al inicio (en " + Math.round(rep.t) + " ms)";
          continue;
        }
        const s0 = rep.t;
        me.pl = sg.slow ? SLOW : 1;
        ui.set("Clip " + (i + 1) + " de " + segs.length + " \xB7 " + lab + " \xB7 grabando", prog(base + 0.5 / segs.length));
        emit({ phase: "rec", i, n: segs.length });
        let frozenN = 0, lastSigN = sigNow();
        rec.resume();
        let wd = performance.now();
        const rt0 = wd;
        let lastT = rep.t, lastMove = wd;
        const hardMs = (t1 - t0) * (sg.slow ? 12 : 6) + 3e4;
        fade = 0.35;
        await wait(120);
        fade = 0.7;
        await wait(120);
        fade = 1;
        while (!cancelled && rep.t < t1 && performance.now() - wd < hardMs) {
          await wait(80);
          const nowp = performance.now();
          {
            const sx = sigNow();
            frozenN = sx != null && sx === lastSigN ? frozenN + 1 : 0;
            lastSigN = sx;
            if (frozenN >= 5 && rep.t < t1) {
              rec.pause();
              me.pl = 8;
              let n = 0;
              while (!cancelled && rep.t < t1 && n < 4e3) {
                await wait(25);
                n++;
                const x = sigNow();
                if (x !== lastSigN) {
                  lastSigN = x;
                  break;
                }
              }
              me.pl = sg.slow ? SLOW : 1;
              frozenN = 0;
              lastT = rep.t;
              lastMove = performance.now();
              if (!cancelled) rec.resume();
              continue;
            }
          }
          if (Math.abs(rep.t - lastT) > 1) {
            lastT = rep.t;
            lastMove = nowp;
          } else if (nowp - lastMove > 1e4) break;
          if (document.hidden) {
            rec.pause();
            const gone = await away();
            wd += gone;
            lastMove += gone;
            if (!cancelled) rec.resume();
          }
        }
        rec.pause();
        recMs += performance.now() - rt0;
        ent.got = [Math.round(s0), Math.round(rep.t)];
        ent.ok = rep.t >= t1 - 150;
        if (!ent.ok) ent.note = "termin\xF3 antes de tiempo (en " + Math.round(rep.t) + " ms)";
      }
    } finally {
      me.pl = speed0;
      drawing = false;
      cancelAnimationFrame(raf);
      try {
        if (lock) lock.release();
      } catch (e) {
      }
    }
    try {
      rec.resume();
    } catch (e) {
    }
    rec.stop();
    await stopped;
    if (cancelled) return null;
    const type = rec.mimeType || pm.mime;
    const blob = new Blob(chunks, { type });
    const okN = report.filter((r) => r.ok).length;
    if (blob.size < 2e4 || !okN) throw new Error("El video sali\xF3 vac\xEDo. " + (report.map((r) => r.note).filter(Boolean)[0] || "Int\xE9ntalo de nuevo."));
    return { blob, type: type.split(";")[0], ext: /mp4/.test(type) ? "mp4" : "webm", seconds: recMs / 1e3, ok: okN, total: report.length, fallback: pm.fallback, q, vert, report };
  }
  async function finish(job, item, res, ui) {
    const name = "Highlights-" + job.name + (job.queue.length > 1 || job.parts > 1 ? "-parte" + (item.part + 1) : "") + "-" + stamp() + "." + res.ext;
    const info = res.ok + " de " + res.total + " clips \xB7 " + Math.round(res.seconds) + " s \xB7 " + res.q.name + (res.vert ? " vertical" : " horizontal") + " \xB7 " + res.ext.toUpperCase() + " \xB7 " + Math.round(res.blob.size / 1024 / 1024 * 10) / 10 + " MB \xB7 " + (res.soundInfo || "sin sonido") + (res.fallback ? ". Este dispositivo no graba MP4: se guard\xF3 en WebM." : "") + (res.ok < res.total ? ". " + (res.total - res.ok) + " clip(s) no se pudieron grabar." : "");
    let save = true;
    if (!job.auto) {
      const url = URL.createObjectURL(res.blob);
      ui.hide();
      save = await resultModal({ url, info });
      try {
        URL.revokeObjectURL(url);
      } catch (e) {
      }
    }
    if (save) await saveFile(name, res.type, new Uint8Array(await res.blob.arrayBuffer()));
    return save;
  }
  function installHlRunner() {
    installEventBar();
    if (timer2) return;
    timer2 = setInterval(async () => {
      const pv = window.__fenixHLPreview;
      const rep0 = window.__fenixRep;
      if (pv && !busy && window.__fenixCurrentId === pv.replayId && rep0 && rep0.len && rep0.me.Qb > 200) {
        window.__fenixHLPreview = null;
        rep0.seek(Math.max(0, pv.t0));
        toast("Mostrando la jugada en la repetici\xF3n");
        return;
      }
      const job = window.__fenixHL;
      if (!job || busy) return;
      const item = job.queue[0];
      if (!item) {
        window.__fenixHL = null;
        emit(null);
        return;
      }
      const rep = window.__fenixRep;
      const host = document.querySelector(".fenix-fit");
      if (window.__fenixCurrentId !== item.replayId || !rep || !host || !rep.len || rep.t == null) {
        if (job.since && Date.now() - job.since > 9e4) {
          window.__fenixHL = null;
          emit(null);
          toast("No se pudo abrir la repetici\xF3n para grabar. Int\xE9ntalo de nuevo.");
          leaveReplay(job);
          closeCover();
        }
        return;
      }
      if (!(rep.me.Qb > 200)) return;
      busy = true;
      const ui = job.auto ? overlay() : window.__fenixHLUi || (window.__fenixHLUi = overlay(true));
      const nP = job.queue.length;
      const prog = (p) => (job.done + p) / (job.done + nP);
      ui.set(job.auto ? "Highlights autom\xE1ticos: preparando\u2026" : "Preparando highlights\u2026", 0);
      try {
        const res = await runOne(job, item, ui, prog);
        job.queue.shift();
        job.done++;
        if (!res) {
          window.__fenixHL = null;
          emit({ phase: "cancel" });
          toast("Grabaci\xF3n cancelada");
          leaveReplay(job);
          closeCover();
        } else {
          const saved = await finish(job, item, res, ui);
          if (job.queue.length && window.__fenixOpenReplay) {
            ui.set("Abriendo la siguiente repetici\xF3n\u2026");
            await wait(600);
            window.__fenixOpenReplay(job.queue[0].replayId);
          } else {
            window.__fenixHL = null;
            emit({ phase: "done", saved });
            leaveReplay(job);
            closeCover();
            toast(saved ? job.auto ? "Highlights autom\xE1ticos guardados" : "Video de highlights guardado" : "Video descartado");
          }
        }
      } catch (e) {
        window.__fenixHL = null;
        const msg = e && e.message ? e.message : "error desconocido";
        emit({ phase: "error", msg });
        ui.hide();
        if (!job.auto) {
          await resultModal({ error: msg });
          leaveReplay(job);
          closeCover();
        } else toast("No se pudo grabar: " + msg);
      }
      if (job.auto) ui.remove();
      busy = false;
    }, 600);
  }
  function soundsOf(part, events, ri) {
    const out = { kicks: [], goals: [], shots: [] };
    if (!part || !part.kicks) return out;
    const offs = part.offs || null;
    const rIdx = (tick3) => {
      let r = 0;
      if (offs) offs.forEach((o, i) => {
        if (o <= tick3) r = i;
      });
      return r;
    };
    part.kicks.forEach((k) => {
      if (k[4] != null && rIdx(k[3]) === ri) out.kicks.push(k[4] * 1e3 / 60);
    });
    (events || []).forEach((e) => {
      if ((e.replay || 0) !== ri) return;
      if (e.type === "goal") out.goals.push(e.ms);
      else if (e.type === "shot" || e.type === "save" || e.type === "block" || e.type === "chance") out.shots.push(e.ms);
    });
    return out;
  }
  function startHighlights({ clips, rec, name, openReplay, names, opts, auto, goals }) {
    const ids = rec.replayIds && rec.replayIds.length ? rec.replayIds : [rec.replayId];
    const part = rec.parts[rec.partIdx];
    const gl = (goals || []).filter((e) => e.type === "goal");
    const by = ids.map((id, i) => ({ replayId: id, part: i, clips: [], goals: gl.filter((e) => (e.replay || 0) === i).map((e) => ({ ms: e.ms, team: e.team, who: e.who, assist: e.assist, own: e.own, sc: e.sc, clock: e.clock })), sounds: soundsOf(part, goals || [], i), base: [gl.filter((e) => (e.replay || 0) < i && e.team === "R").length, gl.filter((e) => (e.replay || 0) < i && e.team === "B").length] }));
    clips.filter((c) => c.selected !== false).forEach((c) => {
      const b = by[c.replay] || by[0];
      b.clips.push({ id: c.id, t0: c.t0, t1: c.t1, label: c.label, type: c.type, score: c.score, goals: c.goals || [], slowGoals: c.slowGoals, main: { type: c.main.type, clock: c.main.clock, who: c.main.who, shooter: c.main.shooter, own: c.main.own, ms: c.main.ms, tick: c.main.tick, sc: c.main.type === "goal" ? c.main.sc : null } });
    });
    const queue = by.filter((b) => b.clips.length);
    if (!queue.length) return { error: "No hay clips seleccionados." };
    if (!recorderSupport().can) return { error: "Este dispositivo no permite grabar video desde la app." };
    if (window.__fenixHL) return { error: "Ya hay un video grab\xE1ndose." };
    void part;
    window.__fenixHL = { name, queue, names, opts: Object.assign({ fmt: "h", quality: "hd", container: "mp4", frame: "mid", fps: 30, slow: false, order: "chrono", sound: true, camera: "fixed" }, opts || {}), auto: !!auto, done: 0, parts: queue.length, since: Date.now() };
    const job = window.__fenixHL;
    job.leave = !auto && typeof navigator !== "undefined" && !navigator.webdriver;
    if (!auto) {
      const ui0 = overlay(true);
      window.__fenixHLUi = ui0;
      ui0.set("Preparando la repetici\xF3n\u2026", 0);
      ui0.onCancel(() => {
        window.__fenixHL = null;
        emit({ phase: "cancel" });
        leaveReplay(job);
        closeCover();
      });
    }
    emit({ phase: "open" });
    openReplay(queue[0].replayId, ids.length > 1 ? ids : void 0);
    return { ok: true };
  }
  async function currentInfo(mode) {
    const id = window.__fenixCurrentId;
    const rec = id && await get("matches", id);
    if (!rec || !rec.parts) return null;
    const part = rec.parts[rec.partIdx];
    const det = detectEvents(part, analyzePart(part));
    const clips = selectClips(det.events, optionsFor(mode || "full"), null);
    window.__fenixHLRec = rec;
    window.__fenixHLEvents = det.events;
    return { id, exact: det.exact, counts: det.counts, events: det.events, clips, gx: part.hl && part.hl.gx, score: [rec.parts[rec.partIdx].scoreRed, rec.parts[rec.partIdx].scoreBlue], kicks: (part.kicks || []).length, withFrame: (part.kicks || []).filter((k) => k[4] != null).length };
  }
  try {
    window.__fenixHLApi = { current: currentInfo, start: (clips, opts) => startHighlights({ goals: window.__fenixHLEvents, clips, rec: window.__fenixHLRec, name: "prueba", openReplay: () => {
    }, names: { R: "Rojo", B: "Azul" }, opts }) };
  } catch (e) {
  }

  // fr-entry.js
  window.__installHl = installHlRunner;
})();
/*! Bundled license information:

react/cjs/react.development.js:
  (**
   * @license React
   * react.development.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

react-dom/cjs/react-dom.development.js:
  (**
   * @license React
   * react-dom.development.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)
*/
