import Callout from "~/components/callout";
import Code from "~/components/code";

export function OidcErrorNotice({ code }: { code: string }) {
  return (
    <Callout className="mb-6" title="单点登录失败" variant="error">
      {getErrorMessage(code)}
    </Callout>
  );
}

function getErrorMessage(code: string) {
  switch (code) {
    case "error_no_query":
      return <p>SSO 提供商未带必需参数正确回跳到 Headplane。请确认你的 SSO 提供商配置正确。</p>;

    case "error_no_session":
    case "error_invalid_session":
      return (
        <p>
          会话数据缺失或无效，无法完成 SSO 登录。请确认 Headplane 的 Cookie 配置正确，且浏览器允许
          Cookie。
        </p>
      );

    case "error_no_sub":
      return (
        <p>
          SSO 提供商未返回有效的用户标识。请确认你的 SSO 提供商已正确配置为提供 <Code>sub</Code>{" "}
          声明。
        </p>
      );

    case "error_auth_failed":
      return <p>与 SSO 提供商认证失败。请稍后再试。Headplane 日志可能有更多信息。</p>;

    case "error_not_allowed":
      return <p>此账号不允许登录。请联系管理员检查登录限制。</p>;

    default:
      return <p>OIDC 认证过程中发生未知错误。请稍后再试。</p>;
  }
}
