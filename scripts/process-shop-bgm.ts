import path from "node:path";
import { postprocessShopBgmMp3 } from "./bgm-postprocess";

const target =
  process.argv[2] ?? path.join(process.cwd(), "public", "audio", "shop-bgm.mp3");

try {
  postprocessShopBgmMp3(path.resolve(target));
  console.log(
    `已处理: ${path.relative(process.cwd(), path.resolve(target))}（去掉末尾约 5 秒并降低响度）`,
  );
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
}
