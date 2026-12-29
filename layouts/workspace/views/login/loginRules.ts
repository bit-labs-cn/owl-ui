import { reactive } from "vue";
import type { FormRules } from "element-plus";
import { uiKitRegistry } from "../../../../ui/contracts/layout";
import { loginPasswordPattern } from "../../../../core/auth/password";

/** 登录校验 */
const loginRules = reactive(<FormRules>{
  username: [
    {
      validator: (_, value, callback) => {
        if (value) callback();
        else
          callback(new Error(uiKitRegistry.translate("login.pureUsernameReg")));
      },
      trigger: "blur"
    }
  ],
  password: [
    {
      validator: (rule, value, callback) => {
        if (value === "") {
          callback(new Error(uiKitRegistry.translate("login.purePassWordReg")));
        } else if (!loginPasswordPattern.test(value)) {
          callback(
            new Error(uiKitRegistry.translate("login.purePassWordRuleReg"))
          );
        } else {
          callback();
        }
      },
      trigger: "blur"
    }
  ]
});

export { loginRules };
