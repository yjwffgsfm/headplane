import Callout from "~/components/callout";
import Code from "~/components/code";

export function OidcErrorNotice({ code }: { code: string }) {
  return (
    <Callout className="mb-6" title="单点登录（SSO）失败" variant="error">
      {getErrorMessage(code)}
    </Callout>
  );
}

function getErrorMessage(code: string) {
  switch (code) {
    case "error_no_query":
      return (
        <p>
          SSO 提供方没有携带所需参数正确重定向回 Headplane。请确保你的 SSO 提供方配置正确。
        </p>
      );

    case "error_no_session":
    case "error_invalid_session":
      return (
        <p>
          由于会话数据缺失或无效，无法完成 SSO 登录。请确保 Headplane 的 Cookie 配置正确，并且你的浏览器正在接受 Cookie。
        </p>
      );

    case "error_no_sub":
      return (
        <p>
          SSO 提供方没有返回有效的用户标识。请确保你的 SSO 提供方已正确配置以提供 <Code>sub</Code> 声明。
        </p>
      );

    case "error_auth_failed":
      return (
        <p>
          与 SSO 提供方进行身份验证失败。请稍后重试。Headplane 日志可能提供更多信息。
        </p>
      );

    default:
      return <p>OIDC 身份验证过程中发生未知错误。请稍后重试。</p>;
  }
}
