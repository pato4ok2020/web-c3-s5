from pathlib import Path

ROOT = Path(".")


def replace_exact(rel_path: str, old: str, new: str) -> None:
    path = ROOT / rel_path
    content = path.read_text(encoding="utf-8")
    if new in content:
        print(f"[SKIP] {rel_path}: уже применено")
        return
    if old not in content:
        raise RuntimeError(f"[ERROR] {rel_path}: не найден фрагмент:\n{old}")
    path.write_text(content.replace(old, new, 1), encoding="utf-8")
    print(f"[OK]   {rel_path}")


def main() -> None:
    # 1. CartProvider.jsx — стабильная сортировка позиций + защита от двойного клика (pendingIds)
    replace_exact(
        "web-frontend/src/context/CartProvider.jsx",
        '  const [orderingId, setOrderingId] = useState(null);',
        '  const [orderingId, setOrderingId] = useState(null);\n'
        '  const [pendingIds, setPendingIds] = useState([]);',
    )

    replace_exact(
        "web-frontend/src/context/CartProvider.jsx",
        '  const cartItems = (cart?.positions ?? [])\n'
        '    .map((position) => ({...position, product: products.find((item) => item.id === position.productId)}))\n'
        '    .filter((item) => item.product);',
        '  const cartItems = (cart?.positions ?? [])\n'
        '    .map((position) => ({...position, product: products.find((item) => item.id === position.productId)}))\n'
        '    .filter((item) => item.product)\n'
        '    .sort((a, b) => a.product.name.localeCompare(b.product.name, "ru") || a.id.localeCompare(b.id));',
    )

    replace_exact(
        "web-frontend/src/context/CartProvider.jsx",
        '  const removeItem = (positionId) => run(() => removeFromCartApi(positionId));\n\n'
        '  const updateAmount = (item, delta) => {\n'
        '    const amount = item.amount + delta;\n'
        '    if (amount <= 0) return removeItem(item.id);\n'
        '    if (delta > 0 && amount > item.product.amount) {\n'
        '      return showToast(`На складе только ${item.product.amount} шт.`);\n'
        '    }\n'
        '    return run(() => updateCartItemApi(item.id, amount));\n'
        '  };',
        '  const runPosition = async (positionId, action) => {\n'
        '    setPendingIds((ids) => (ids.includes(positionId) ? ids : [...ids, positionId]));\n'
        '    try {\n'
        '      await run(action);\n'
        '    } finally {\n'
        '      setPendingIds((ids) => ids.filter((id) => id !== positionId));\n'
        '    }\n'
        '  };\n\n'
        '  const removeItem = (positionId) => runPosition(positionId, () => removeFromCartApi(positionId));\n\n'
        '  const updateAmount = (item, delta) => {\n'
        '    const amount = item.amount + delta;\n'
        '    if (amount <= 0) return removeItem(item.id);\n'
        '    if (delta > 0 && amount > item.product.amount) {\n'
        '      return showToast(`На складе только ${item.product.amount} шт.`);\n'
        '    }\n'
        '    return runPosition(item.id, () => updateCartItemApi(item.id, amount));\n'
        '  };',
    )

    replace_exact(
        "web-frontend/src/context/CartProvider.jsx",
        '        orderingId,\n'
        '        updateAmount,',
        '        orderingId,\n'
        '        pendingIds,\n'
        '        updateAmount,',
    )

    # 2. CartItem.jsx — блокировать кнопки на время запроса
    replace_exact(
        "web-frontend/src/components/Cart/CartItem.jsx",
        'const CartItem = (props) => {\n'
        '  const {item} = props;\n'
        '  const {updateAmount, removeItem} = useContext(CartContext);\n\n'
        '  return (\n'
        '    <>\n'
        '      <span className="cart-item-name">{item.product.name}</span>\n'
        '      <span className="cart-item-price">{formatMoney(item.product.cost)} BYN × </span>\n'
        '      <div className="cart-qty">\n'
        '        <button onClick={() => updateAmount(item, -1)}>−</button>\n'
        '        <span>{item.amount}</span>\n'
        '        <button onClick={() => updateAmount(item, 1)}>+</button>\n'
        '      </div>\n'
        '      <span className="cart-item-total">{formatMoney(item.product.cost * item.amount)} BYN</span>\n'
        '      <button className="remove-btn" onClick={() => removeItem(item.id)}>\n'
        '        ✕\n'
        '      </button>\n'
        '    </>\n'
        '  );\n'
        '};',
        'const CartItem = (props) => {\n'
        '  const {item} = props;\n'
        '  const {pendingIds = [], updateAmount, removeItem} = useContext(CartContext);\n'
        '  const disabled = pendingIds.includes(item.id);\n\n'
        '  return (\n'
        '    <>\n'
        '      <span className="cart-item-name">{item.product.name}</span>\n'
        '      <span className="cart-item-price">{formatMoney(item.product.cost)} BYN × </span>\n'
        '      <div className="cart-qty">\n'
        '        <button disabled={disabled} onClick={() => updateAmount(item, -1)}>−</button>\n'
        '        <span>{item.amount}</span>\n'
        '        <button disabled={disabled} onClick={() => updateAmount(item, 1)}>+</button>\n'
        '      </div>\n'
        '      <span className="cart-item-total">{formatMoney(item.product.cost * item.amount)} BYN</span>\n'
        '      <button className="remove-btn" disabled={disabled} onClick={() => removeItem(item.id)}>\n'
        '        ✕\n'
        '      </button>\n'
        '    </>\n'
        '  );\n'
        '};',
    )

    # 3. CartItems.jsx — стабильный порядок групп компаний в корзине
    replace_exact(
        "web-frontend/src/components/Cart/CartItems.jsx",
        '      {Object.entries(cartItemsGroupByCompany).map(([companyId, {\n'
        '        company,\n'
        '        name,\n'
        '        items\n'
        '      }]) => (',
        '      {Object.entries(cartItemsGroupByCompany)\n'
        '        .sort(([idA, a], [idB, b]) => (a.name ?? "").localeCompare(b.name ?? "", "ru") || idA.localeCompare(idB))\n'
        '        .map(([companyId, {\n'
        '          company,\n'
        '          name,\n'
        '          items\n'
        '        }]) => (',
    )

    # 4. ProductsList.jsx — стабильный порядок товаров (не прыгают при редактировании и checkout)
    replace_exact(
        "web-frontend/src/components/Products/ProductsList.jsx",
        "  const visible = products?.filter((product) => product.isAvailable !== false);\n"
        "  if (!visible?.length) return <p>Продуктов пока нет</p>;",
        "  const visible = products\n"
        "    ?.filter((product) => product.isAvailable !== false)\n"
        "    .slice()\n"
        "    .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'ru') || a.id.localeCompare(b.id));\n"
        "  if (!visible?.length) return <p>Продуктов пока нет</p>;",
    )

    # 5. Companies.jsx — стабильный tie-breaker при одинаковом рейтинге
    replace_exact(
        "web-frontend/src/components/Companies/Companies.jsx",
        '  if (feedbacks) withRatings.sort((left, right) => right.rating - left.rating);',
        '  withRatings.sort((left, right) =>\n'
        '    (feedbacks ? right.rating - left.rating : 0) ||\n'
        '    left.name.localeCompare(right.name, "ru") ||\n'
        '    left.id.localeCompare(right.id)\n'
        '  );',
    )

    # 6. Company.jsx — не дёргать лишний раз отзывы с ретраями при невалидном ID компании
    replace_exact(
        "web-frontend/src/components/Companies/Company.jsx",
        '  const {data: feedbacks = [], isLoading: loadingFeedbacks} = useQuery({\n'
        '    queryKey: ["review", companyId],\n'
        '    queryFn: () => fetchApi(`company/${companyId}/review`),\n'
        '  });',
        '  const {data: feedbacks = [], isLoading: loadingFeedbacks} = useQuery({\n'
        '    queryKey: ["review", companyId],\n'
        '    queryFn: () => fetchApi(`company/${companyId}/review`),\n'
        '    enabled: Boolean(company),\n'
        '    retry: false,\n'
        '  });',
    )

    # 7. CompanyOrders.jsx — сортировка заказов по createdAt (свежие сверху) и позиций внутри
    replace_exact(
        "web-frontend/src/components/Offices/CompanyOrders.jsx",
        '      <ul className="orders-list">\n'
        '        {[...orders].reverse().map((order) => {',
        '      <ul className="orders-list">\n'
        '        {[...orders]\n'
        '          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt) || a.id.localeCompare(b.id))\n'
        '          .map((order) => {',
    )

    replace_exact(
        "web-frontend/src/components/Offices/CompanyOrders.jsx",
        '              <ul className="order-items">\n'
        '                {order.positions.map((item, index) => {\n'
        '                  const product = getProduct(item.productId);\n'
        '                  return (\n'
        '                    <li key={index}>',
        '              <ul className="order-items">\n'
        '                {[...order.positions]\n'
        '                  .sort((a, b) =>\n'
        '                    (getProduct(a.productId)?.name ?? a.productId).localeCompare(\n'
        '                      getProduct(b.productId)?.name ?? b.productId,\n'
        '                      \'ru\',\n'
        '                    ) || (a.id ?? \'\').localeCompare(b.id ?? \'\'),\n'
        '                  )\n'
        '                  .map((item, index) => {\n'
        '                    const product = getProduct(item.productId);\n'
        '                    return (\n'
        '                      <li key={item.id ?? index}>',
    )

    # 8. UserOrders.jsx — сортировка заказов по createdAt (свежие сверху) и позиций внутри
    replace_exact(
        "web-frontend/src/components/Offices/UserOrders.jsx",
        '      <ul className="orders-list">\n'
        '        {[...placedOrders].reverse().map((order) => {',
        '      <ul className="orders-list">\n'
        '        {[...placedOrders]\n'
        '          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt) || a.id.localeCompare(b.id))\n'
        '          .map((order) => {',
    )

    replace_exact(
        "web-frontend/src/components/Offices/UserOrders.jsx",
        '              <ul className="order-items">\n'
        '                {order.positions.map((item, index) => {\n'
        '                  const product = getProduct(item.productId);\n'
        '                  return (\n'
        '                    <li key={index}>',
        '              <ul className="order-items">\n'
        '                {[...order.positions]\n'
        '                  .sort((a, b) =>\n'
        '                    (getProduct(a.productId)?.name ?? a.productId).localeCompare(\n'
        '                      getProduct(b.productId)?.name ?? b.productId,\n'
        '                      \'ru\',\n'
        '                    ) || (a.id ?? \'\').localeCompare(b.id ?? \'\'),\n'
        '                  )\n'
        '                  .map((item, index) => {\n'
        '                    const product = getProduct(item.productId);\n'
        '                    return (\n'
        '                      <li key={item.id ?? index}>',
    )

    # 9. FeedbacksList.jsx — сортировка отзывов по createdAt (чтобы при редактировании не прыгали)
    replace_exact(
        "web-frontend/src/components/Feedbacks/FeedbacksList.jsx",
        '    return (\n'
        '      <ul className="feedbacks-list">\n'
        '        {feedbacks.map((fb) => (',
        '    const sorted = [...feedbacks].sort(\n'
        '      (a, b) => new Date(b.createdAt) - new Date(a.createdAt) || a.id.localeCompare(b.id)\n'
        '    );\n'
        '    return (\n'
        '      <ul className="feedbacks-list">\n'
        '        {sorted.map((fb) => (',
    )

    print("\nГотово! Сортировка и защита от скачков применены.")


if __name__ == "__main__":
    main()